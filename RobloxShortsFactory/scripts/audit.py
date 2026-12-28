#!/usr/bin/env python3
"""Audit de l'ordinateur (lecture seule). À lancer sur ton PC puis coller le résultat dans le chat."""
import os, platform, shutil, subprocess, sys
def sh(c):
    try: return subprocess.run(c, capture_output=True, text=True, timeout=20, errors="replace").stdout.strip()
    except Exception: return ""
print("Système :", platform.system(), platform.release(), "| Python", platform.python_version(), "| coeurs :", os.cpu_count())
if os.name == "nt":
    ps = lambda q: sh(["powershell", "-NoProfile", "-Command", q])
    print("CPU :", ps("(Get-CimInstance Win32_Processor).Name"))
    print("RAM (Go) :", ps("[math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory/1GB)"))
    print("GPU :", ps("(Get-CimInstance Win32_VideoController).Name -join ', '"))
elif platform.system() == "Darwin":
    print("CPU :", sh(["sysctl", "-n", "machdep.cpu.brand_string"]), "| RAM (octets) :", sh(["sysctl", "-n", "hw.memsize"]))
else:
    print("CPU :", next((l.split(":")[1].strip() for l in open("/proc/cpuinfo") if "model name" in l), "?"), "|", open("/proc/meminfo").readline().strip())
print("GPU NVIDIA :", sh(["nvidia-smi", "--query-gpu=name,memory.total", "--format=csv,noheader"]) or "non détecté")
print("Disque libre (Go) :", shutil.disk_usage(os.path.expanduser("~")).free // 10**9)
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
for t in ("ffmpeg", "ffprobe", "git"): print(t, ":", shutil.which(t) or "ABSENT")
try:
    from generate import python_blender
    print("Blender :", python_blender()[0])
except SystemExit as e: print("Blender : ABSENT")
