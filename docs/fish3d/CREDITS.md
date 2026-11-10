# Credits and licenses

## Fish models and textures: CC0 1.0
The 20 fish meshes, their photo textures and the per-species swimming parameters (length, snout, wavelength,
frequency, amplitude, envelope) are the **Fish Kit by @nachat_dayo**, dedicated to the public domain (CC0 1.0).
You may copy, modify and use them commercially without permission or credit. Credit is not required, but it is
kind: Fish Kit by @nachat_dayo, https://cda-social.github.io/fish/gallery.html

The meshes were extracted from `fish_library.blend`, which ships inside the Blender add-on
"Shoals by KIRI Engine".

## What is NOT in this package
The Shoals add-on's own Python code and Geometry Nodes setup (`__init__.py`, `nodes.py`, ...) are licensed
GPL-3.0-or-later. **None of that code is used here.** `fishSwim.js` is an independent implementation of a simple
travelling-wave body animation that only reads the CC0 per-species numbers stored in the Fish Kit data.
If you ever copy code from the add-on itself into your website, the GPL's terms would apply to that code.

## three.js
MIT License, (c) three.js authors. Loaded from npm / CDN, not bundled here.
