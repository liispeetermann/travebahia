#!/bin/bash
# Records every phrase in the Learn Portuguese app with Amazon Polly and saves MP3s in
# public/assets/audio/{pt,en}/. Only missing files are recorded, so re-run it after adding phrases.
# Until recordings exist, the app uses the best voice the visitor's browser offers.
#
# Needs an AWS access key with permission for "polly:SynthesizeSpeech". Either:
#   - put it in ~/.aws/credentials under [default] (aws_access_key_id / aws_secret_access_key), or
#   - export AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY before running.
# Voices (female by default): Brazilian Portuguese — Camila, Vitoria (female), Thiago (male). US English — Danielle, Ruth, Joanna (female), Matthew, Stephen (male).
# Generative voices (most natural on long sentences) are tried first, then neural.
# Set ENGINES="neural" to use neural only.
set -e
cd "$(dirname "$0")/.."
PT_VOICE="${PT_VOICE:-Camila}"
EN_VOICE="${EN_VOICE:-Danielle}"
ENGINES="${ENGINES:-generative neural}"
PT_RATE="${PT_RATE:-90%}"          # neural only: a little slower than normal speech, easier for learners
REGION="${AWS_REGION:-us-east-1}"
PROFILE="${AWS_PROFILE:-default}"

KEY="$AWS_ACCESS_KEY_ID"; SECRET="$AWS_SECRET_ACCESS_KEY"; TOKEN="$AWS_SESSION_TOKEN"
if [ -z "$KEY" ] && [ -f "$HOME/.aws/credentials" ]; then
  read_cred() { awk -v p="[$PROFILE]" -v k="$1" '$0==p{f=1;next} /^\[/{f=0} f{split($0,a,"=");gsub(/ /,"",a[1]);gsub(/^ +| +$/,"",a[2]); if(a[1]==k){print a[2];exit}}' "$HOME/.aws/credentials"; }
  KEY=$(read_cred aws_access_key_id); SECRET=$(read_cred aws_secret_access_key); TOKEN=$(read_cred aws_session_token)
fi
if [ -z "$KEY" ] || [ -z "$SECRET" ]; then
  echo "No AWS key found. Add one to ~/.aws/credentials or export AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY (see the top of this script)."; exit 1
fi

OUT=public/assets/audio; mkdir -p "$OUT/pt" "$OUT/en"
LIST="$(mktemp -t learn-audio).js"
cat src/content-learn.js src/content-learn-practice.js tools/audio-list.js > "$LIST"
LINES="$(osascript -l JavaScript "$LIST")"; rm -f "$LIST"

xml_escape() { printf '%s' "$1" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g' -e "s/'/\&apos;/g" -e 's/"/\&quot;/g'; }
json_escape() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'; }

made=0; skipped=0; failed=0
while IFS=$'\t' read -r lang key text; do
  [ -z "$key" ] && continue
  file="$OUT/$lang/$key.mp3"
  if [ -s "$file" ]; then skipped=$((skipped+1)); continue; fi
  if [ "$lang" = pt ]; then code=pt-BR; voice=$PT_VOICE; else code=en-US; voice=$EN_VOICE; fi
  extra=(); [ -n "$TOKEN" ] && extra=(-H "x-amz-security-token: $TOKEN")
  ok=0; lasterr=""
  for engine in $ENGINES; do
    if [ "$engine" = neural ] && [ "$lang" = pt ]; then
      ssml="<speak><prosody rate=\"$PT_RATE\">$(xml_escape "$text")</prosody></speak>"
      body="{\"Engine\":\"neural\",\"LanguageCode\":\"$code\",\"VoiceId\":\"$voice\",\"OutputFormat\":\"mp3\",\"SampleRate\":\"24000\",\"TextType\":\"ssml\",\"Text\":\"$(json_escape "$ssml")\"}"
    else
      body="{\"Engine\":\"$engine\",\"LanguageCode\":\"$code\",\"VoiceId\":\"$voice\",\"OutputFormat\":\"mp3\",\"SampleRate\":\"24000\",\"Text\":\"$(json_escape "$text")\"}"
    fi
    if curl -sS --fail-with-body --aws-sigv4 "aws:amz:$REGION:polly" --user "$KEY:$SECRET" "${extra[@]}" \
         -H 'Content-Type: application/json' --data-binary "$body" \
         "https://polly.$REGION.amazonaws.com/v1/speech" -o "$file.part" 2>/dev/null; then ok=1; break; fi
    lasterr="$(cat "$file.part" 2>/dev/null)"
  done
  if [ $ok = 1 ]; then
    mv "$file.part" "$file"; made=$((made+1)); printf '.'
  else
    echo; echo "Failed: [$lang] $text"; echo "$lasterr"; rm -f "$file.part"; failed=$((failed+1))
  fi
done <<< "$LINES"
echo

# manifest: tells the app which recordings exist
{ printf 'window.LEARN_AUDIO = {'; first=1
  for f in "$OUT"/pt/*.mp3 "$OUT"/en/*.mp3; do [ -e "$f" ] || continue
    k="$(basename "$(dirname "$f")")/$(basename "$f" .mp3)"; [ $first = 1 ] && first=0 || printf ','; printf '"%s":1' "$k"; done
  printf '};\n'; } > "$OUT/manifest.js"

echo "Recorded $made new, kept $skipped existing, $failed failed. Now run ./build.sh to publish them into the site."
