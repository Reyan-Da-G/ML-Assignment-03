@echo off
echo Installing dependencies...
pip install -r requirements.txt
echo.
echo Starting Tortoise TTS Flask Server...
echo Open your browser at: http://localhost:5000
echo.
python app.py
pause
