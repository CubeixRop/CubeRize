"""Collect license files from the isolated build environment, never the user's."""

from __future__ import annotations

import importlib.metadata
import json
import shutil
import sys
from pathlib import Path


def main() -> None:
    destination = Path(sys.argv[1])
    destination.mkdir(parents=True, exist_ok=True)
    inventory = []
    for distribution in sorted(importlib.metadata.distributions(), key=lambda item: item.metadata["Name"].lower()):
        name = distribution.metadata["Name"]
        target = destination / name
        license_files = []
        for item in distribution.files or []:
            parts = Path(str(item)).parts
            filename = Path(str(item)).name.lower()
            if (any(part.lower() in {"licenses", "license"} for part in parts)
                    or filename.startswith(("license", "licence", "copying", "notice"))):
                source = Path(distribution.locate_file(item))
                if source.is_file():
                    target.mkdir(exist_ok=True)
                    # Dist-info paths keep bundled third-party notices distinct.
                    relative = Path(*[part for part in parts if part not in {"..", "."}])
                    output = target / relative
                    output.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(source, output)
                    license_files.append(output.relative_to(destination).as_posix())
        inventory.append({
            "name": name, "version": distribution.version,
            "license": distribution.metadata.get("License-Expression") or distribution.metadata.get("License", ""),
            "project_urls": distribution.metadata.get_all("Project-URL") or [],
            "license_files": license_files,
        })
    python_license = Path(sys.base_prefix) / "LICENSE.txt"
    if not python_license.is_file():
        raise RuntimeError("Python license text is required for the frozen runtime")
    shutil.copyfile(python_license, destination / "PYTHON-LICENSE.txt")
    (destination / "inventory.json").write_text(json.dumps({
        "python": sys.version.split()[0],
        "python_source": f"https://www.python.org/downloads/release/python-{sys.version_info.major}{sys.version_info.minor}{sys.version_info.micro}/",
        "packages_in_isolated_build_environment": inventory,
    }, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
