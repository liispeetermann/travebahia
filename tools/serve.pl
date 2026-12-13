#!/usr/bin/perl
# Local preview server (perl is built into macOS): perl tools/serve.pl [port] [folder]
# Serves the built site with the same clean URLs as GitHub Pages:
#   /destinations/salvador  → destinations/salvador.html
#   /blog/                  → blog/index.html
# Each request is handled in its own process, so idle browser connections never block the others.
use strict; use warnings; use IO::Socket::INET; use POSIX ();
my $port = shift || 8081; my $root = shift || '.';
my %types = (html=>'text/html; charset=utf-8', css=>'text/css; charset=utf-8', js=>'application/javascript; charset=utf-8', json=>'application/json', svg=>'image/svg+xml', xml=>'application/xml', txt=>'text/plain; charset=utf-8', webmanifest=>'application/manifest+json', jpg=>'image/jpeg', jpeg=>'image/jpeg', png=>'image/png', webp=>'image/webp', avif=>'image/avif', gif=>'image/gif', ico=>'image/x-icon', woff2=>'font/woff2');
my $srv = IO::Socket::INET->new(LocalAddr=>'127.0.0.1', LocalPort=>$port, Listen=>64, ReuseAddr=>1, Proto=>'tcp') or die "Cannot use port $port ($!). Is another preview already running?\n";
$SIG{CHLD} = 'IGNORE';
print "Serving $root at http://localhost:$port\n";
while (1) {
  my $c = $srv->accept or next;
  my $pid = fork;
  if (!defined $pid) { close $c; next; }
  if ($pid) { close $c; next; }            # parent: back to accepting
  close $srv;                              # child: handle this one request
  local $SIG{ALRM} = sub { POSIX::_exit(0) }; alarm 15;
  my $req = <$c> // ''; while (my $l = <$c>) { last if $l =~ /^\r?\n$/ }
  my ($method, $path) = $req =~ m{^(GET|HEAD)\s+([^\s?#]+)};
  $method //= 'GET'; $path //= '/';
  $path =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge; $path =~ s/\.\.//g;
  my $f = "$root$path";
  if ($f =~ m{/$}) { $f .= 'index.html' }
  elsif (-f "$f.html") { $f .= '.html' }
  elsif (-d $f) { $f .= '/index.html' }
  my $code = '200 OK'; unless (-f $f) { $f = "$root/404.html"; $code = '404 Not Found' }
  my ($ext) = $f =~ /\.(\w+)$/; my $type = $types{lc($ext // '')} // 'application/octet-stream';
  my $body = ''; if (open(my $fh, '<:raw', $f)) { local $/; $body = <$fh> // ''; close $fh }
  print $c "HTTP/1.1 $code\r\nContent-Type: $type\r\nContent-Length: ".length($body)."\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n";
  print $c $body if $method ne 'HEAD';
  close $c; POSIX::_exit(0);
}
