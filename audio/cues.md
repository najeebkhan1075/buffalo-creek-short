# Buffalo Creek Flood - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,111,206 samples = 64.817 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.7 LU, max momentary -8.0 LUFS, max short-term -12.3 LUFS
- Stems: voice -13.6 LUFS, music -23.9 LUFS, sfx -32.6 LUFS (voice gain +6.43 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 6.19 dB, active (>0.1 dB) on 17.80 % of samples, >0.5 dB on 8.91 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         2.7 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.6 LUFS
    LRA high:  -12.9 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-3.16 | -12.0 | -21.7 | -34.9 | -21.5 | 9.5 | 6.6 | 2.7 |
| setting | 3.16-10.05 | -12.6 | -23.1 | -30.6 | -22.4 | 9.8 | 8.8 | 5.6 |
| action | 10.05-36.12 | -13.4 | -23.5 | -34.5 | -23.2 | 9.8 | 10.0 | 3.2 |
| burst (dropout) | 36.12-44.61 | -14.7 | -49.6 | -30.4 | -30.4 | 15.7 | 16.9 | 9.4 |
| return | 44.61-48.44 | -13.6 | -25.6 | -44.0 | -25.5 | 11.9 | 10.4 | 6.6 |
| bowl | 48.44-55.18 | -14.2 | -25.6 | -34.2 | -25.1 | 10.9 | 10.1 | 6.2 |
| consequence | 55.18-58.51 | -12.8 | -23.3 | -35.6 | -23.0 | 10.3 | 8.2 | 4.6 |
| callback | 58.51-64.82 | -15.1 | -26.2 | -35.0 | -25.7 | 10.6 | 9.6 | 5.8 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, bowl -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -10.8, setting -8.2, action -8.2, return -9.0, bowl -10.5, consequence -10.3, callback -11.1, dropout -8.2.

Rides (music only, dB): 2.70-3.15 s -3.0, 35.60-36.10 s -4.0, 64.00-64.50 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill 3.0-3.95 under 'over sixteen towns.' |
| 4.45 | 134 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 8.40 | 252 | full band: theme A3-A4 (cymbal) under the mining hollow, morning |
| 10.45 | 314 | action march: three refuse dams, rain, cracks, domino fall (theme repeats) |
| 35.15 | 1054 | action: snare roll crescendo into the dead stop on the black wave |
| 36.12 | 1084 | DEAD STOP on the black wave - music silent through the loss, respectful |
| 44.80 | 1344 | warm return: pad, soft low brass, vibes as investigators reject act of God |
| 48.55 | 1456 | analogy: music-box theme A1 over the sand-wall-on-jelly analogy |
| 51.75 | 1552 | inspections and engineering: march returns, 6 whistlers, theme A1-A4 |
| 55.30 | 1659 | stronger rules: warm pad under the safe engineered dam |
| 58.51 | 1755 | brief held breath at the memorial names |
| 58.95 | 1768 | callback: memorial and valley, relaxed swung version, vibes, walking pizzicato bass, brushes |
| 64.35 | 1930 | final Bb chord on built by people, rings out to the end |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.6 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_farm (bed, integrated) | sea air: breeze, gulls, water (hook-setting) | -29 | -29.0 | -42.6 | +0.00 |
| 2 | 1.680 | 50.4 | bell_knock | distant mine bell over the black lake (hook) | -8 | -14.0 | -27.6 | +0.00 |
| 3 | 3.157 | 94.7 | family_murmur | morning murmur in the mining hollow, light rain | -10 | -16.0 | -29.7 | +0.00 |
| 4 | 12.755 | 382.7 | warning_clank | wet slurry layers: refuse clank + settle rattle | -7 | -13.0 | -26.6 | +0.00 |
| 5 | 18.346 | 550.4 | cat_bell | rain on the pond, far tipple bell (gentle) | -16 | -22.0 | -35.6 | +0.20 |
| 6 | 20.955 | 628.6 | release_clank | cracks in Dam Three: stone tap + creak | -10 | -16.0 | -29.6 | +0.00 |
| 7 | 26.361 | 790.8 | exploded_hit | Dam Three falls: refuse slide + splash | -6 | -12.0 | -25.6 | +0.00 |
| 8 | 30.281 | 908.4 | doors_smash | 132 million gallons rush down (no voices) | -5 | -11.0 | -24.6 | +0.00 |
| 9 | 33.264 | 997.9 | fall_whistle | town after town: water whoosh + splash | -6 | -12.0 | -25.6 | +0.00 |
| 10 | 36.122 | 1083.7 | amb_blast (bed, integrated) | black-water rumble bed (wave and loss, gentle, respectful) | -18 | -18.0 | -31.6 | +0.00 |
| 11 | 36.122 | 1083.7 | house_wreck | black wave: strain whoosh + soft thud (gentle) | -5 | -11.0 | -24.6 | +0.00 |
| 12 | 36.122 | 1083.7 | impact_boom | wave moment: soft thud, then quiet | -12 | -18.0 | -31.6 | +0.00 |
| 13 | 44.610 | 1338.3 | amb_farm2 (bed, integrated) | hollow air returns (investigators-analogy-engineering-memorial) | -30 | -30.0 | -43.6 | +0.00 |
| 14 | 48.441 | 1453.2 | squeeze_creak | sand wall creak on the jelly | -9 | -15.0 | -28.6 | +0.00 |
| 15 | 49.900 | 1497.0 | hands_strain | jelly wobble: soft whoosh + creak | -10 | -16.0 | -29.6 | +0.00 |
| 16 | 51.624 | 1548.7 | empty_swell | inspection swell as engineering demanded | -10 | -16.0 | -29.6 | +0.00 |
| 17 | 55.181 | 1655.4 | empty_pop | stronger rules: soft pop + relief | -5 | -11.0 | -24.6 | +0.00 |
| 18 | 55.181 | 1655.4 | survived_clank | safe dam: quiet inspection clanks | -11 | -17.0 | -30.6 | +0.00 |
| 19 | 58.513 | 1755.4 | chickens_gone | memorial quiet murmur, names honoured | -13 | -19.0 | -32.9 | +0.00 |
| 20 | 61.446 | 1843.4 | crater_steps | quiet steps at the memorial | -16 | -22.0 | -35.6 | +0.00 |
| 21 | 62.246 | 1867.4 | theatre_step | quiet memorial step 2/3 at the memorial | -16 | -22.0 | -35.6 | +0.20 |
| 22 | 63.046 | 1891.4 | theatre_step | quiet memorial step 3/3 at the memorial | -16 | -22.0 | -35.6 | +0.00 |
| 23 | 63.917 | 1917.5 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.6 | +0.30 |
