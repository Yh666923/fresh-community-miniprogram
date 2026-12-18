# ============================================================
# 社区生鲜配送系统 - 后端启动脚本
# 用法：
#   .\start.ps1              默认 MySQL 模式（交互输入密码）
#   .\start.ps1 -Mode json   JSON 文件模式（零依赖）
#   .\start.ps1 -Mode mysql -Password 123456  指定密码直接启动
# ============================================================
param(
    [ValidateSet("mysql","json")]
    [string]$Mode = "mysql",

    [string]$Host_ = "127.0.0.1",
    [int]$Port = 3306,
    [string]$User = "root",
    [string]$Password = "",
    [string]$Database = "fresh_community",
    [int]$ServerPort = 3000
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ""
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host "   社区生鲜配送系统 - 后端启动脚本" -ForegroundColor Cyan
Write-Host "===========================================" -ForegroundColor Cyan
Write-Host ""

# ---------- MySQL 模式 ----------
if ($Mode -eq "mysql") {
    Write-Host "[数据源] MySQL 数据库" -ForegroundColor Green

    # 检查 sync-mysql 是否安装
    $nodeModules = Join-Path $scriptDir "node_modules"
    $syncMysqlPath = Join-Path $nodeModules "sync-mysql"
    if (-not (Test-Path $syncMysqlPath)) {
        Write-Host "[安装依赖] 正在安装 sync-mysql ..." -ForegroundColor Yellow
        npm --prefix $scriptDir install sync-mysql
        if ($LASTEXITCODE -ne 0) {
            Write-Host "[错误] sync-mysql 安装失败，请检查网络或手动执行: npm install" -ForegroundColor Red
            exit 1
        }
        Write-Host "[安装依赖] sync-mysql 安装完成" -ForegroundColor Green
    }

    # 交互输入密码（未通过参数传入时）
    if ([string]::IsNullOrWhiteSpace($Password)) {
        $secure = Read-Host "请输入 MySQL 密码 (root)" -AsSecureString
        $ptr = [System.Runtime.InteropServices.Marshal]::SecureStringToGlobalAllocUnicode($secure)
        $Password = [System.Runtime.InteropServices.Marshal]::PtrToStringUni($ptr)
        [System.Runtime.InteropServices.Marshal]::ZeroFreeGlobalAllocUnicode($ptr)
    }

    # 设置环境变量
    $env:DB_DRIVER = "mysql"
    $env:MYSQL_HOST = $Host_
    $env:MYSQL_PORT = $Port.ToString()
    $env:MYSQL_USER = $User
    $env:MYSQL_PASSWORD = $Password
    $env:MYSQL_DATABASE = $Database
    $env:PORT = $ServerPort.ToString()

    Write-Host ""
    Write-Host "连接参数:" -ForegroundColor DarkGray
    Write-Host "  数据库 : $Database" -ForegroundColor DarkGray
    Write-Host "  主机   : $Host_`:$Port" -ForegroundColor DarkGray
    Write-Host "  用户   : $User" -ForegroundColor DarkGray
    Write-Host ""

    # 测试 MySQL 连接
    Write-Host "[连通性] 正在测试 MySQL 连接..." -ForegroundColor Yellow
    try {
        $connStr = "Server=$Host_;Port=$Port;Uid=$User;Pwd=$Password;Database=$Database;"
        $conn = New-Object MySql.Data.MySqlClient.MySqlConnection($connStr)
    } catch {
        # 没有 MySql.Data 程序集，用简单端口检测
        $tcp = Test-NetConnection -ComputerName $Host_ -Port $Port -WarningAction SilentlyContinue
        if (-not $tcp.TcpTestSucceeded) {
            Write-Host "[错误] 无法连接到 MySQL $Host_`:$Port" -ForegroundColor Red
            Write-Host "        请确认 MySQL 服务已启动" -ForegroundColor Red
            exit 1
        }
        Write-Host "[连通性] MySQL 端口可达" -ForegroundColor Green
    }
}

# ---------- JSON 模式 ----------
else {
    Write-Host "[数据源] JSON 文件存储（零依赖模式）" -ForegroundColor Green
    $env:DB_DRIVER = $null
    $env:PORT = $ServerPort.ToString()
}

Write-Host ""
Write-Host "[启动服务] 正在启动后端服务 (端口 $ServerPort)..." -ForegroundColor Yellow
Write-Host "          按 Ctrl+C 停止服务" -ForegroundColor DarkGray
Write-Host ""

Set-Location $scriptDir
node app.js
