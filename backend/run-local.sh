#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# The temporary SDK is a fallback for the current computer, not a shipped dependency.
if ! command -v dotnet >/dev/null 2>&1; then
  if [[ -x /private/tmp/mai-dotnet/dotnet ]]; then
    export DOTNET_ROOT=/private/tmp/mai-dotnet
    export PATH="$DOTNET_ROOT:$PATH"
  else
    echo "Установите .NET SDK 10: https://dotnet.microsoft.com/download/dotnet/10.0"
    exit 1
  fi
fi
if [[ "$(dotnet --version)" != 10.* ]]; then
  echo "Нужен .NET SDK 10"
  exit 1
fi

export ASPNETCORE_ENVIRONMENT=Development
export Database__Provider=Sqlite
export Mail__Delivery=Local
export DOTNET_CLI_TELEMETRY_OPTOUT=1
export DOTNET_NOLOGO=1
if [[ $# -eq 2 && "$1" == "--grant-admin" ]]; then
  exec dotnet run --project MyProject_API --configuration Release --no-launch-profile -- --grant-admin "$2"
fi

if [[ "${1:-}" == "--rebuild-frontend" ]]; then
  frontend="${MAI_FRONTEND_PATH:-../poteryashki-frontend}"
  if [[ ! -f "$frontend/package.json" ]]; then
    echo "Не найдена папка фронтенда. Укажите MAI_FRONTEND_PATH"
    exit 1
  fi
  frontend="$(cd "$frontend" && pwd)"
  command -v npm >/dev/null 2>&1 || { echo "Для пересборки нужен Node.js 22.16+"; exit 1; }
  (cd "$frontend" && npm ci && VITE_API_BASE_URL= npm run build)
  python3 scripts/copy-frontend.py "$frontend/dist"
elif [[ $# -gt 0 ]]; then
  echo "Использование: ./run-local.sh [--rebuild-frontend | --grant-admin почта]"
  exit 1
fi

if [[ ! -f MyProject_API/wwwroot/index.html ]]; then
  echo "Нет сборки фронтенда. Запустите ./run-local.sh --rebuild-frontend"
  exit 1
fi
echo "Сайт: http://127.0.0.1:5080"
echo "Локальный режим: код подтверждения будет показан на странице, письма не отправляются"
echo "Остановка: Ctrl+C. База, фото и ключи сохраняются в папке data"
exec dotnet run --project MyProject_API --configuration Release --no-launch-profile --urls http://127.0.0.1:5080
