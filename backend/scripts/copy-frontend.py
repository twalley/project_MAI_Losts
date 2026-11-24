#!/usr/bin/env python3
"""Copy a built frontend into the API. Run from the backend directory."""
from pathlib import Path
import shutil
import sys

source = Path(sys.argv[1]).resolve()
target = Path(__file__).resolve().parents[1] / 'MyProject_API' / 'wwwroot'
if not (source / 'index.html').is_file():
    raise SystemExit('Не найден dist/index.html')
if target == source or target in source.parents or source in target.parents:
    raise SystemExit('Папки сборки и назначения должны быть разными')
if target.exists():
    shutil.rmtree(target)
shutil.copytree(source, target)
print('Сборка фронтенда скопирована в MyProject_API/wwwroot')
