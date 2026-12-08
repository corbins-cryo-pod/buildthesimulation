# BNC source audit beyond the patch bench

The extended screen upgrades 16 equipment records from unresolved to a
configuration-specific documentary finding: five native BNC cases and eleven
where the documented function uses a different connector. The complete machine
readable delta is `src/lib/crystal-palace/bnc-extended-audit.js`. None creates a
socket in the Palace or shows that an entire device lacks BNC.

## Confirmed hardware, not new virtual ports

| Register ID | Source and scope | Why it is not currently a patch socket |
| --- | --- | --- |
| 05-03 | [Bruker NanoScope V controller operator help](https://www.nanophys.kth.se/nanolab/afm/icon/bruker-help/Content/NanoScopeV%20Controller%20Guide/Operation/AuxiliarySignalPaths.htm) names BNC auxiliary signal connectors. The register’s reconstruction explicitly includes NanoScope V. | The native controller is not the AFM head. Establish the hardware apertures and register their positions before adding click targets. Do not copy the connector bank to NanoScope 6. |
| 05-07 | [Cascade Microtech Summit guide, revision E](https://www.scu.edu/media/school-of-engineering/photos/cns/Cascade-11861-6-Manual.pdf#page=27) names the MicroChamber hardware-interlock BNC. The [OEM configuration table](https://inup.iitm.ac.in/assets/docus/brochure/Cascade_Microtech_Summit_12000B-AP_Semiautomatic_Probe_Station_Broucher.pdf#page=15) includes a MicroChamber on the exact 11000B-AP. | Safety interlock only. Do not treat the interlock as electrical measurement or assign the nearby chuck a BNC based on a different chuck variant. |
| 14-05 | [Optics11 Piuma manual](https://www.manualslib.com/manual/1640842/Optics11-Piuma-Nanoindenter.html?page=9) names the front analog output on the OP1550 interferometer and the matching rear controller input. | Paired equipment readout, not a generic input to the head. Its optical Sensor jack uses a different connection. DDS and piezo variants require separate evidence. |
| 15-07 | [FUJIFILM VisualSonics manual, p. 48](https://www.cpu.edu.cn/_upload/article/files/bc/19/7c0b27b4411a8b5d606ee7896715/868c7659-7890-41aa-9f0b-69ffc7c9b01e.pdf#page=48) confirms the LAZR-X configuration’s rear Trig In/Out BNC connections. | The released mesh deliberately omitted the back-panel hardware; do not float connectors in front of a blank surface. The physiology socket and its optional cable are separate. |
| 15-08 | [Iconeus IcoScan/OEM](https://iconeus.com/products/software-suite/) identifies multiple native BNC synchronization ports on Iconeus One. | Location and individual directions are not established on the sealed lower-cart model. Keep the entire connector bank documentary until both the physical panels and their documented roles are matched. |

## Why some seemingly likely devices remain unresolved

- Nikon Ti2-E stand: the [Nikon controller help](https://www.nisoftware.net/NikonSaleApplication/Help/Docs-D/eng_d/reference.devices.html)
  discusses BNC expansion and the [vendor application note](https://downloads.microscope.healthcare.nikon.com/phase4/literature/Application-Notes/Hardware-Triggering.pdf#page=2)
  describes the separate breakout. The reconstructed stand is not that box.
- Yokogawa CSU-W1 offers [optional/variant-dependent synchronization
  functions](https://www.yokogawa.com/uk/solutions/products-and-services/life-science/spinning-disk-confocal/).
  A TTL signal specification does not identify the connector. Camera,
  microscope stand and spinning-disc head ports cannot be combined into
  a single presumed socket. ZEISS Lattice Lightsheet 7 also documents
  trigger functions but the physical connector type needs a better source.
- [ZEISS ELYRA 7 operator instructions, p. 472](https://www.manualslib.com/manual/2996526/Zeiss-Elyra-7.html?page=472)
  describe an optional user interface box with BNC. It is not identified
  in the register’s stand-only reconstruction. The ISS/B&H FLIM upgrades
  for LSM 980 are similarly separate variants. Leica STELLARIS examples
  with trigger boxes are not proof the modeled tauSTED configuration
  includes the identified external BNC breakout.
- [Diagnosys pupilometer instructions](https://support.diagnosysllc.com/hc/en-us/articles/213531963-Pupilometry-Module-Setup)
  document a trigger BNC on selected Espion consoles and a separate video
  adapter. They do not resolve the exact installed console variant for the
  register’s provisional E3/ColorDome configuration.
- Instron 5900-series literature describes sensor adapters and optional
  conditioning modules. The 5944/5969 cabinet must not inherit the
  [6800 BNC output board](https://instron.com/en/resources/blog/2026/november/6800-series-controller-expansion-synchronized-data/).
  The Anton Paar MCR 302’s configurable outputs and specially fitted
  environmental modules also do not prove a BNC on the shared model.
- Bruker BioSpec 70/30 is a bore-only reference in the Palace. An AVANCE
  electronics or custom coil example elsewhere is not evidence of an
  accessible BNC on the modeled assembly.
- The manufacturer manuals for the deposition, etch, printing, wet-processing,
  and cell-culture variants do not justify guessing port types from a round
  surface feature or from the word RF. Some systems may use separate
  equipment, appropriate coax or signal control; retain unresolved where
  the register and a connector-specific source do not establish the same port.

The test `node --test tests/bnc-extended-audit.mjs` validates the evidence
schema against the canonical register and protects the key variant exclusions.
