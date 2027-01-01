# Aftertone

[Music credits and licences](CREDITS.md)

A personal chromesthesia sketchbook built with TypeScript and Expo SDK 58. Use Node 24 and an SDK 58-compatible Expo Go installation.

## Start

Run `npm ci` after unpacking the source archive. Run `npm start` and scan the terminal QR code on a phone on the same network. For a browser preview run `npm run web`. No backend credentials or native build are needed.

## Nocturne in C minor, Op. 48 No. 1

Choose a work from the Library. Each player opens with a continuous two-staff score. Tap the title for credits. Score toggles notation without interrupting playback. Tap the score or drag the timeline to seek. The controls flanking Play jump five seconds in either direction. Pause and switching to Studio preserve your current position for this session. Softer passages move the fabric more slowly while the recording plays at its original speed. The two staves share one continuous fabric. Upper and lower staff colours mingle as individual dots near the middle. Tap Studio for the interactive piano.

Frédéric Chopin, Leipzig first edition, Breitkopf & Härtel, 1842, plate 6653. [First Editions of Fryderyk Chopin’s Music](https://github.com/pl-wnifc/humdrum-chopin-first-editions/blob/master/kern/048-1-BH-001.krn), © 2017–2021 The Fryderyk Chopin Institute (nifc.pl), chopinscores.org, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Library copy PL-Wbfc 4379/n. Digital transcription by Tomasz Sierawski, Emilia Ziętek and Jędrzej Mróz.

The public-domain first edition is laid out as a single system with Verovio 6.5. [Luke Faulkner’s performance via Musopen](https://commons.wikimedia.org/wiki/File:Chopin_Nocturne_in_C_minor_Op._48_no._1_Luke_Faulkner.ogg) is dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Leading and trailing silence were trimmed and the audio converted to MP3. The cursor follows a spectral alignment of the first edition to the performance. Timing is approximate, especially around ornaments and rubato. Printed tempo and time signature markings are omitted in the player. The full recording drives visual brightness. The staves approximate the two hands. Some mixed beams and ties may be imperfect. The Library currently offers Chopin only. It does not import arbitrary scores.

## Debussy · Première Arabesque

Patrizia Prati’s live piano performance in Madrid on 17 May 2016 and its synchronized audiovisual adaptation are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Aftertone converted the supplied Ogg to MP3 and aligned the score and animation to her playing across all 107 bars of the [Mutopia transcription](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1777). The cursor interpolates within each measure. Printed system breaks retain their clefs and key signatures. See [credits](CREDITS.md) for the edition, MIDI and recording sources.

## Archived study · Invention No. 1 in C major, BWV 772

The study remains in the source for visual tests. Its sampled audio and score are excluded from the app.

J. S. Bach, Bach-Gesellschaft Ausgabe, volume III, edited by Carl Ferdinand Becker, Breitkopf & Härtel, Leipzig, 1853, printed page 1. [University of Łódź scan](https://bcul.lib.uni.lodz.pl/dlibra/publication/1031/edition/797), digital page 22. The public-domain printed score was transcribed for this app and engraved with Verovio. The performance uses the CC0 Kawai samples credited below. Tempo, articulation, dynamics and ornament realization are interpretive choices. Shorter attacks receive paler small flecks. A detached C major reduces G's weight further. In the Invention, connected grace notes up to 125 ms apart share a visual envelope with their resolution. Higher ornaments pull existing strands out by a distance based on the interval before they rejoin the line. These are provisional settings driven by note lengths, independent of composer. The Library keeps a separate session bookmark for each player.

## Studio

The piano covers A0 through C8. Notes strikes a key on every tap. With the pedal up, each new note replaces the previous note in both Notes and Piano. Turn on Sustain pedal to layer notes and let released keys fade naturally. Lifting the pedal keeps only the newest key still held. Score opens the Library. Release damps all sounding notes. Octave changes are silent. Dynamics has two settings per marking from ppp through fff.

The centred Piano keyboard normally runs from C through D in the next octave, limited to A0–C8. Only Notes has a Play/Release button. Tap ♯ ♭ to switch between sharp and flat labels. The animation phase follows the continuous display clock through rests and repeated strikes.

Pitches 15 semitones or more above the lowest member of a fabric start a new fabric to its right. This grouping is provisional for larger chords. D with A deepens the red and adds purple. F♯ contributes sparse flecks in that combination. Adjacent B and C add a subtle pulse. Other combinations use provisional weights.

The browser uses a smoothed, falling contour derived from 20 ms loudness measurements. The pedal changes the damper timing without restarting the motion. A faint moving grey field extends to the edges. The same particles take on the note colour during playback and return to grey on release. Output device latency, browser scheduling, and the display refresh rate can affect the perceived cutoff.

The browser uses 73 isolated Kawai grand samples from the [Versilian Community Sample Library](https://github.com/sgossner/VCSL), dedicated to the public domain under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The source folder is Chordophones/Zithers/Grand Piano, Kawai/Sustains, player perspective. The recordings were trimmed, normalized, downmixed and MP3 encoded for offline use. The player selects the nearest recorded key and one of two velocity layers. The 16 dynamics positions also adjust playback gain. The sample bank is in src/data/kawai.json, keyed by MIDI number and source velocity.

## Listening notes

The personal listening journal and chord comparisons are retained in the source but removed from the player interface. Existing observations remain in local browser storage. The localhost preview and standalone HTML can have separate storage.

Expo Go uses expo-audio with bundled MP3s and estimates the visual decay envelope. Native playback still needs device testing. Chord canvas and calibration remain in the source tree, temporarily hidden. Existing note calibrations override the primary studio colour.

Run `npm run typecheck`, `npm test` and `npx expo export --platform all` for checks. Review Expo and react-native-svg dependency advisories before distribution.
