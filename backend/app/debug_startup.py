# debug_startup.py
import sys
import traceback
import os

print(f"Current Working Directory: {os.getcwd()}")
print("Attempting to import 'main' module...")

try:
    import main
    print("✅ SUCCESS: 'main.py' was imported correctly.")
    print("The issue might be how uvicorn is called.")
except Exception:
    print("\n❌ CRITICAL ERROR FOUND:")
    print("--------------------------------------------------")
    traceback.print_exc()
    print("--------------------------------------------------")