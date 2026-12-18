<#
.SYNOPSIS
PowerShell runner for standalone skill repository api-grpc-protobuf-microservices.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/api-grpc-protobuf-microservices'
)

$ErrorActionPreference = 'Stop'
$SkillId = '028'
$SkillSlug = 'api-grpc-protobuf-microservices'
$RepoUrl = 'https://github.com/vbc-official/api-grpc-protobuf-microservices.git'

$RequiredInputs = @(
    @{ Field = 'Service Boundaries'; Detail = 'RPC methods, unary vs server/client/bidi streaming requirements, and payload sizes.' },
    @{ Field = 'SLA & Latency Targets'; Detail = 'Per-RPC timeout budgets, retryable error codes, and target throughput (RPS).' },
    @{ Field = 'Repo & Codegen Setup'; Detail = 'Monorepo or Buf Schema Registry setup and target language runtimes.' },
    @{ Field = 'Transport Security'; Detail = 'mTLS mesh (Istio/Linkerd) or application-level TLS and metadata auth tokens.' }
)
$Checklist = @(
    'Versioned .proto definitions passing buf lint and buf breaking checks.',
    'Generated client/server stubs for all target languages.',
    'Interceptors for tracing, logging, auth, and panic recovery wired into server startup.',
    'grpc.health.v1 endpoint and deadline-propagation tests passing.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'High-Throughput gRPC Services and Protobuf Versioning'
            Category = 'Backend & API Architecture'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
