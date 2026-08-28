# ==============================================================
# BetIQ — start the database stack (WSL2-native PostgreSQL + Redis)
# Usage:  powershell -ExecutionPolicy Bypass -File E:\BETIQ\start-db.ps1
# ==============================================================
# Starts a hidden persistent WSL session (keeps the VM alive),
# waits for systemd to bring up postgresql + redis (enabled services),
# then verifies ports 5432/6379 from Windows.

Write-Host "[1/3] Launching WSL keepalive session (keeps VM alive)..."
$existing = Get-Process -Name wsl -ErrorAction SilentlyContinue
if (-not $existing) {
  Start-Process -FilePath 'wsl.exe' -ArgumentList '-d','Ubuntu-24.04','-u','root','--','bash','-c','while true; do sleep 3600; done' -WindowStyle Hidden
  Write-Host "      keepalive started."
} else {
  Write-Host "      keepalive already running (wsl.exe pid: $($existing.Id -join ', '))."
}

Write-Host "[2/3] Waiting for VM boot + services (postgresql, redis)..."
Start-Sleep -Seconds 20

Write-Host "[3/3] Verifying ports from Windows..."
$code = @'
const net=require('net');(async()=>{let allOpen=true;
for(const p of [5432,6379]){
  const r=await new Promise(res=>{const s=net.connect({host:'127.0.0.1',port:p});
    s.on('connect',()=>{s.destroy();res('OPEN')});
    const t=setTimeout(()=>{s.destroy();res('CLOSED')},3000);
    s.on('error',()=>{clearTimeout(t);res('CLOSED')})});
  if(r!=='OPEN') allOpen=false;
  console.log('127.0.0.1:'+p+' -> '+r)}
process.exit(allOpen?0:1)})()
'@
$code | Out-File -FilePath "$env:TEMP\betiq-portcheck.js" -Encoding ascii
node "$env:TEMP\betiq-portcheck.js"
if ($LASTEXITCODE -eq 0) {
  Write-Host ""
  Write-Host "SUCCESS: PostgreSQL (5432) and Redis (6379) are reachable." -ForegroundColor Green
  Write-Host "You can now run:  npm run dev"
} else {
  Write-Host ""
  Write-Host "WARNING: ports not reachable yet. Try increasing the wait or run:" -ForegroundColor Yellow
  Write-Host "  wsl -d Ubuntu-24.04 -u prof1088 -e bash -c `"sudo systemctl status postgresql redis-server`""
}
