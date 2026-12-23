import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import experiment


class Checkpoint(unittest.TestCase):
    def test_nested_identity(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "blobs").mkdir()

            def blob(kind, data):
                digest = hashlib.sha256(data).hexdigest()
                (root / "blobs" / ("sha256-" + digest)).write_bytes(data)
                return dict(mediaType=kind, digest="sha256:" + digest, size=len(data))

            config = blob("config", b"cfg")
            layers = [blob("tensor", b"weights")]
            inner = json.dumps(dict(config=config, layers=layers)).encode()
            model = blob("application/vnd.docker.distribution.manifest.v2+json", inner)
            layers.extend([blob("list", b"index"), model])
            outer = json.dumps(dict(config=config, layers=layers)).encode()
            path = root / "manifests/registry.ollama.ai/library/qwen3.5/9b"
            path.parent.mkdir(parents=True)
            path.write_bytes(outer)
            tag = dict(name=experiment.MODEL, digest=model["digest"][7:], size=10)
            with patch.dict(experiment.CONFIG, digest=hashlib.sha256(outer).hexdigest()):
                self.assertEqual(experiment.checkpoint([tag], root)["served"], tag["digest"])
                for wrong in [dict(digest="unrelated"), dict(size=1), dict(remote_host="cloud")]:
                    with self.assertRaises(RuntimeError):
                        experiment.checkpoint([{**tag, **wrong}], root)
                (root / "blobs" / layers[0]["digest"].replace(":", "-")).write_bytes(b"changed")
                with self.assertRaisesRegex(RuntimeError, "blob"):
                    experiment.checkpoint([tag], root)
                path.write_bytes(outer + b" ")
                with self.assertRaisesRegex(RuntimeError, "manifest"):
                    experiment.checkpoint([tag], root)
