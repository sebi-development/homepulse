#!/usr/bin/env bash
# colima-up — create or start the HomePulse Colima VM (profile "homepulse"), sized for this Mac.
# Same script on both machines; it detects Air vs Pro and RAM.
# Override any value for one run:  CPU=6 MEM=10 colima-up   (other profile: PROFILE=name)
set -euo pipefail

model=$(system_profiler SPHardwareDataType | awk -F': ' '/Model Name/{print $2}')
ram_gb=$(( $(sysctl -n hw.memsize) / 1024 / 1024 / 1024 ))

if [[ $model == *Air* ]]; then
  # Fanless: keep the VM small so sustained load doesn't throttle the whole Mac.
  cpu=4
  mem=$(( ram_gb <= 16 ? 4 : 6 ))
  disk=60
else
  # Pro: more headroom, still leaves most RAM to macOS, VS Code, Brave.
  cpu=6
  mem=$(( ram_gb / 3 )); (( mem > 12 )) && mem=12
  disk=100
fi

cpu=${CPU:-$cpu}; mem=${MEM:-$mem}; disk=${DISK:-$disk}
profile=${PROFILE:-homepulse}

if [[ -f "$HOME/.colima/$profile/colima.yaml" ]]; then
  # VM exists: CPU and memory can change on any start. Disk, VM type and
  # mount type are fixed at creation, so they are not passed here.
  echo "Starting existing VM: ${cpu} CPU / ${mem} GiB"
  colima start "$profile" --cpu "$cpu" --memory "$mem"
else
  echo "Creating VM ($model, ${ram_gb} GiB RAM): ${cpu} CPU / ${mem} GiB / ${disk} GiB disk"
  colima start "$profile" \
    --arch aarch64 \
    --vm-type vz \
    --mount-type virtiofs \
    --mount-inotify \
    --cpu "$cpu" --memory "$mem" --disk "$disk"
fi

colima status "$profile"
