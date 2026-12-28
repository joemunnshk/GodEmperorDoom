# Local social drafts

On macOS with Python 3 and Pillow installed, run from the repository root:

```sh
python3 socials/prepare.py
```

Pass a catalogue ID to select a specific item, for example
`python3 socials/prepare.py secret-wars-2-second`. Automatic selection skips
duplicate artwork and existing draft folders.

Each folder under `socials/queue/` contains captions, two portrait images and
a vertical cover. The cover is a still image. Review the captions, crops and
image permissions before posting. Existing folders prevent repeat generation
on this Mac only. No publishing service or credentials are required.

GitHub Pages serves this repository. Keep drafts and credentials out of Git.
