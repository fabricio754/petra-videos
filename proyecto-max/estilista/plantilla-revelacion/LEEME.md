# Plantilla Revelación (tipo Pixly) — Estilista

Entrada: 2 fotos con el mismo encuadre (vacía real + amoblada con IA).
Salida: video de 5 s; los muebles aparecen uno por uno (de atrás hacia adelante) sobre el cuarto real,
con acercamiento suave y paralaje 3D; al final entra la luz cálida. La ventana y el cuarto son los de la foto real.

Herramientas gratis en CPU: SAM (facebook/sam-vit-base) recorta cada mueble; Depth Anything V2 Small da la profundidad.

Instalar: pip install torch torchvision transformers opencv-python-headless scipy pillow
Red: huggingface.co, cdn-lfs.huggingface.co y us.aws.cdn.hf.co (con HF_HUB_DISABLE_XET=1).

Uso:
  HF_HUB_DISABLE_XET=1 python3 revelacion.py vacia.jpg amoblada.png salida.mp4 [--seg 5] [--max_obj 12] [--debug carpeta]
Tarda ~2 min en CPU de 4 núcleos. --debug guarda el mapa de muebles detectados y cuadros de muestra.
Ejemplo: oficina-311/pixly/10-revelacion-plantilla.mp4 (comparación: 11-comparacion-pixly-vs-plantilla.mp4).
