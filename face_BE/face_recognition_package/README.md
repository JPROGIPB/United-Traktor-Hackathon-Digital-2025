# Lightweight Stream Face Recognition + Anti-Spoof (package)

**What's included**
- main.py — main streaming loop (webcam) with anti-spoof checks and Firebase push
- anti_spoof.py — blink, motion, LBP texture classifier (incremental train)
- dataset_manager.py — manage embeddings, add new samples, KNN rebuild
- firebase_utils.py — Firebase init & push utilities (Realtime DB)
- collect_new.py — capture new samples and append to dataset
- train_lbp.py — script to train/update LBP anti-spoof model
- requirements.txt — recommended pip packages

**Important notes before running**
1. Install dependencies: `pip install -r requirements.txt`
2. Download dlib's landmark model `shape_predictor_68_face_landmarks.dat` from dlib.net
   and place it in the project root (or update SHAPE_PREDICTOR_PATH in anti_spoof.py).
3. Place your Firebase service account JSON and set the path in main.py (SERVICE_ACCOUNT_JSON)
   and DATABASE_URL.
4. The package uses `face_recognition` (dlib embeddings). dlib installation may require build tools
   on Windows. Use prebuilt wheel if needed.
5. After adding new person samples with `collect_new.py`, KNN will be rebuilt automatically.

**How to use (quick)**
1. (Optional) Prepare anti-spoof dataset and run `python train_lbp.py` to train LBP model.
2. Add new people: `python collect_new.py` and capture samples.
3. Run the stream: `python main.py`

