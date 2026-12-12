#!/usr/bin/env bash
# Prepara una sesion nueva para la cadena INM (todo gratis, en CPU).
set -e
pip install --break-system-packages -q torch torchvision transformers huggingface_hub opencv-python-headless scipy pillow numpy
which ffmpeg >/dev/null || (apt-get update -qq && apt-get install -y -qq ffmpeg)
echo "Cadena INM lista. Red necesaria: huggingface.co, cdn-lfs.huggingface.co, us.aws.cdn.hf.co (con HF_HUB_DISABLE_XET=1)"
