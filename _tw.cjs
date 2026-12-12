$files = Get-ChildItem -Path "src/components/store","src/app/(store)","src/app/admin","src/components/admin" -Recurse -Include *.tsx,*.ts
foreach($f in $files){
  $s = Get-Content -Raw $f.FullName
  $n = $s
  $n = $n.Replace('text-white','text-black')
  $n = $n.Replace('hover:text-white','hover:text-black')
  $n = $n.Replace('placeholder:text-muted/50','placeholder:text-muted/70')
  $n = $n.Replace('bg-navy-950/80','bg-white/90')
  $n = $n.Replace('bg-navy-950/60','bg-white/80')
  $n = $n.Replace('bg-navy-950/40','bg-white/70')
  $n = $n.Replace('bg-black/70','bg-black/40')
  $n = $n.Replace('border-white/25','border-black/20')
  $n = $n.Replace('border-white/20','border-black/15')
  $n = $n.Replace('border-white/15','border-black/15')
  $n = $n.Replace('hover:bg-white/5','hover:bg-black/5')
  $n = $n.Replace('hover:bg-white/[0.02]','hover:bg-black/[0.02]')
  $n = $n.Replace('bg-white/10','bg-black/5')
  $n = $n.Replace('text-navy-950','text-white')
  $n = $n.Replace('focus-visible:ring-offset-navy-950','focus-visible:ring-offset-white')
  $n = $n.Replace('bg-navy-900/40','bg-black/[0.03]')
  $n = $n.Replace('bg-navy-900/60','bg-black/[0.03]')
  $n = $n.Replace('bg-navy-950/95','bg-white/98')
  $n = $n.Replace('bg-navy-900/98','bg-white/98')
  $n = $n.Replace('bg-navy-800/70','bg-white')
  $n = $n.Replace('bg-navy-800/60','bg-white')
  $n = $n.Replace('text-black/90','text-black/90')
  if($n -ne $s){ Set-Content -Encoding UTF8 $f.FullName $n; Write-Host "changed $($f.FullName)" }
}
