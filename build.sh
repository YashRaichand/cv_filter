#!/usr/bin/env bash
set -e

echo "=== Installing Python dependencies ==="
pip install -r backend/requirements.txt

echo "=== Training ML Model ==="
python backend/ml/train.py

echo "=== Build complete ==="