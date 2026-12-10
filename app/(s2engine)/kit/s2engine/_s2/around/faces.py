"""
The faces in the run's pictures (scripts/updatr/faces.mjs runs it once a
run, over every picture the photo check fetched).

Reads a JSON list of image files on stdin; writes, for each, its size and
the faces found, as fractions of the picture (0 to 1), on stdout, with the
detector that found them:

    {"how": "yunet", "found": {"<file>": {"w": 1200, "h": 1800, "faces": [[x, y, w, h, score], ...]}}}

A file that will not decode is null. The detector is OpenCV's YuNet, its
small model kept next to this script (face_detection_yunet_2023mar.onnx,
MIT, from opencv_zoo); without it, the Haar cascade that comes with
OpenCV's package, stricter so that it finds fewer faces that are not.
Free, on the machine, no model calls. It finds faces, never names them.

    python3 scripts/updatr/faces.py [--model path] < files.json
"""
import json
import os
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.path.join(HERE, "faces", "face_detection_yunet_2023mar.onnx")
# Looked at no larger than this on its longer side: enough for the face of
# someone shot head to toe, fast on the runner's CPU.
LONG = 1024
# YuNet's confidence, at least (its own default is 0.9; 0.75 keeps a face in
# profile or under a headpiece, which a press tour has plenty of).
SCORE = 0.75


def yunet(path):
    det = cv2.FaceDetectorYN.create(path, "", (320, 320), SCORE, 0.3, 50)

    def find(img):
        h, w = img.shape[:2]
        det.setInputSize((w, h))
        _, found = det.detect(img)
        if found is None:
            return []
        return [[float(f[0]), float(f[1]), float(f[2]), float(f[3]), float(f[14])] for f in found]

    return find


def haar():
    cascade = cv2.CascadeClassifier(os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml"))
    if cascade.empty():
        raise RuntimeError("no Haar cascade")

    def find(img):
        grey = cv2.equalizeHist(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
        side = max(24, int(min(img.shape[:2]) * 0.04))
        found = cascade.detectMultiScale(grey, scaleFactor=1.1, minNeighbors=10, minSize=(side, side))
        return [[float(x), float(y), float(w), float(h), 1.0] for (x, y, w, h) in found]

    return find


def main():
    model = MODEL
    if "--model" in sys.argv:
        model = sys.argv[sys.argv.index("--model") + 1]
    find = None
    how = "haar"
    if os.path.exists(model) and hasattr(cv2, "FaceDetectorYN"):
        try:
            find = yunet(model)
            how = "yunet"
        except Exception as err:  # a model this OpenCV cannot read: the cascade
            print(f"faces: YuNet unavailable ({err})", file=sys.stderr)
    if find is None:
        find = haar()
    files = json.load(sys.stdin)
    out = {}
    for f in files:
        try:
            raw = np.fromfile(f, dtype=np.uint8)
            img = cv2.imdecode(raw, cv2.IMREAD_COLOR)
        except Exception:
            img = None
        if img is None:
            out[f] = None
            continue
        h, w = img.shape[:2]
        k = min(1.0, LONG / max(w, h))
        small = cv2.resize(img, (max(1, round(w * k)), max(1, round(h * k))), interpolation=cv2.INTER_AREA) if k < 1 else img
        sh, sw = small.shape[:2]
        try:
            faces = find(small)
        except Exception:
            faces = []
        out[f] = {
            "w": w,
            "h": h,
            "faces": [[round(x / sw, 4), round(y / sh, 4), round(fw / sw, 4), round(fh / sh, 4), round(s, 3)] for x, y, fw, fh, s in faces],
        }
    json.dump({"how": how, "found": out}, sys.stdout)


if __name__ == "__main__":
    main()
