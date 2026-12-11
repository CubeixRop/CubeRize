#!/usr/bin/env bash
# Build redistributable Windows x64 media tools from the supplied exact sources.
# Run in Linux/WSL with make, nasm, pkg-config, and MinGW-w64 x86_64 POSIX GCC.
set -euo pipefail
build_root="${1:?Usage: build-media-tools.sh /absolute/build/root}"
mkdir -p "$build_root"
build_root="$(cd "$build_root" && pwd)"
prefix="$build_root/prefix"
mkdir -p "$prefix/include" "$prefix/lib/pkgconfig" "$build_root/work" "$build_root/tools/notices"
cd "$build_root/sources"
sha256sum -c <<'HASHES'
0aa2b1de2a5698b20a23e93d539a9a8e82ca0117496c5bdf05d198805f42bb3b  ffmpeg.tar.gz
090d730e867fc63631782a1287974635d1237d0fa7c6fd1d09fd543620a56689  x264.tar.gz
b9258cf6254e7f7c37f1cd61dba943a1c5ea3cff5718c789834dac359094f5f7  zlib.tar.gz
HASHES
for name in ffmpeg x264 zlib; do
  mkdir -p "$build_root/work/$name"
  tar -xzf "$name.tar.gz" --strip-components=1 -C "$build_root/work/$name"
done
cd "$build_root/work/zlib"
make -f win32/Makefile.gcc PREFIX=x86_64-w64-mingw32- -j8 libz.a
cp libz.a "$prefix/lib/"
cp zlib.h zconf.h "$prefix/include/"
cat > "$prefix/lib/pkgconfig/zlib.pc" <<EOF
prefix=$prefix
libdir=\${prefix}/lib
includedir=\${prefix}/include
Name: zlib
Description: zlib compression library
Version: 1.3.2
Libs: -L\${libdir} -lz
Cflags: -I\${includedir}
EOF
cd "$build_root/work/x264"
./configure --host=x86_64-w64-mingw32 --cross-prefix=x86_64-w64-mingw32- \
  --prefix="$prefix" --enable-static --disable-cli --disable-opencl \
  --bit-depth=8 --extra-ldflags=-static
make -j8
make install
cd "$build_root/work/ffmpeg"
export PKG_CONFIG_LIBDIR="$prefix/lib/pkgconfig"
./configure --prefix="$prefix" --target-os=mingw32 --arch=x86_64 \
  --enable-cross-compile --cross-prefix=x86_64-w64-mingw32- \
  --pkg-config=pkg-config --pkg-config-flags=--static \
  --extra-cflags="-I$prefix/include" --extra-ldflags="-L$prefix/lib -static" \
  --disable-autodetect --disable-shared --enable-static --disable-doc \
  --disable-debug --disable-ffplay --disable-network --enable-gpl --enable-libx264 --enable-zlib
make -j8 ffmpeg.exe ffprobe.exe
cp ffmpeg.exe ffprobe.exe "$build_root/tools/"
cp COPYING.GPLv2 "$build_root/tools/notices/LICENSE"
cp "$build_root/work/x264/COPYING" "$build_root/tools/notices/LICENSE-x264"
cp "$build_root/work/zlib/LICENSE" "$build_root/tools/notices/LICENSE-zlib"
cp ffbuild/config.log "$build_root/tools/notices/ffmpeg-config.log"
cp config.h "$build_root/tools/notices/ffmpeg-config.h"
x86_64-w64-mingw32-objdump -p ffmpeg.exe > "$build_root/tools/notices/ffmpeg-pe-imports.txt"
x86_64-w64-mingw32-gcc --version > "$build_root/tools/notices/compiler-version.txt"
printf '%s\n' 'Media tools built successfully.'
