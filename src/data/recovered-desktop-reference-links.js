// Review-owned, read-only subset for the recovered desktop station dossier.
// These records never supply passive network requests, textures, or local files.
export const RECOVERED_DESKTOP_REFERENCE_SCHEMA = 'bts.crystal-palace.recovered-desktop-references.v1';
export const RECOVERED_LINK_ONLY_REFERENCES = Object.freeze({
  "02-01": {
    "model": "Karl SUSS MA6/BA6 Gen 4",
    "photos": [
      {
        "title": "NIST’s SUSS MA/BA6 Gen 4 installation",
        "publisher": "National Institute of Standards and Technology",
        "url": "https://www.nist.gov/image/suss-microtec-maba6-gen4-mask-aligner",
        "scope": "The NIST installation is the selected exterior reference; neither this view nor another facility’s handbook establishes all tooling options.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Original NIST source and credit. No local image was restored.",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "nist.gov",
          "sourceLabel": "NIST’s SUSS MA/BA6 Gen 4 installation",
          "checked": "2026-12-02"
        },
        "imageOrigin": "facility-photograph",
        "sourceUrl": "https://www.nist.gov/image/suss-microtec-maba6-gen4-mask-aligner"
      }
    ],
    "handbooks": [
      {
        "title": "GMU facility SOP: SUSS MA/BA6",
        "publisher": "George Mason University Nanofabrication Facility",
        "url": "https://nff.gmu.edu/wp-content/uploads/2025/12/SOP-SUSS-MABA6.pdf#page=6",
        "scope": "Facility procedure with a control/holder photo reference. The documented GMU installation is not the NIST installation or an original OEM operator manual.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "different-installation",
        "rights": "Source link only. No redistribution permission was established for this audience.",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "nff.gmu.edu",
          "sourceLabel": "GMU facility SOP: SUSS MA/BA6",
          "checked": "2026-12-02"
        },
        "edition": "December 2025",
        "kind": "facility-sop",
        "completePublication": false,
        "publisherRole": "facility"
      }
    ],
    "notes": "Recovered source subset. No complete exact OEM operating manual is claimed."
  },
  "02-02": {
    "model": "Karl SUSS MJB3",
    "photos": [
      {
        "title": "Harvard MJB3 operator photograph and annotated controls",
        "publisher": "Harvard Center for Nanoscale Systems",
        "url": "https://cns1.rc.fas.harvard.edu/facilities/docs/SOP057_r2_3_MJB3%20Contact%20Aligner.pdf#page=2",
        "scope": "The facility SOP contains a photograph of Harvard’s OL-3 MJB3 installation. An annotated facility photo is not the manufacturer handbook.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Source link only. No redistribution permission was established for this audience.",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "cns1.rc.fas.harvard.edu",
          "sourceLabel": "Harvard MJB3 operator photograph and annotated controls",
          "checked": "2026-12-02"
        },
        "imageOrigin": "facility-photograph",
        "sourceUrl": "https://cns1.rc.fas.harvard.edu/facilities/docs/SOP057_r2_3_MJB3%20Contact%20Aligner.pdf#page=2"
      }
    ],
    "handbooks": [
      {
        "title": "MJB 3 Mask Aligner: Operator’s Reference Manual",
        "publisher": "Karl Süss",
        "url": "https://ipsiras.ru/Lab/CKPO/Nanofot/doc/SussMJB-3.pdf",
        "scope": "The copy includes all eight numbered chapters. Separately listed power-supply and schematic attachments were not established in the scan.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Source link only. No redistribution permission was established for this audience.",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "ipsiras.ru",
          "sourceLabel": "MJB 3 Mask Aligner: Operator’s Reference Manual",
          "checked": "2026-12-02",
          "pages": 110,
          "sha256": "ad3f6dd022d2e74834a51a55dc0a811b3cb8171fb82e1bed4ec19b720c3b1451",
          "lastPrintedPage": "8-14"
        },
        "edition": "February 1984 • Revision A",
        "kind": "operator-manual",
        "completePublication": false
      }
    ],
    "notes": "Authentic numbered operator core; complete binder or separate appendices not claimed."
  },
  "02-04": {
    "model": "Heidelberg Instruments DWL 2000 / NIST 6-inch reference",
    "photos": [
      {
        "title": "DWL 2000 at NIST NanoFab",
        "publisher": "National Institute of Standards and Technology",
        "url": "https://www.nist.gov/image/laserwriterjpg",
        "scope": "Same NIST cabinet installation used as the 6-inch reference; only the photographed external features are established.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Original NIST source and credit. No local image was restored.",
        "sourceUrl": "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-heidelberg-instruments-dwl-2000-laser-pattern-generator",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "nist.gov",
          "sourceLabel": "DWL 2000 at NIST NanoFab",
          "checked": "2026-12-02"
        },
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "DWL 2000 User Handbook, Cornell installation",
        "publisher": "Cornell NanoScale Facility",
        "url": "https://www.cnfusers.cornell.edu/sites/default/files/Equipment-Resources/DWL2000Manual2026.pdf",
        "scope": "Facility-authored handbook for Cornell’s DWL 2000, not the manufacturer’s operating publication and not the selected NIST 6-inch configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Source link only. No redistribution permission was established for this audience.",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "cnfusers.cornell.edu",
          "sourceLabel": "DWL 2000 User Handbook, Cornell installation",
          "checked": "2026-12-02",
          "pages": 56
        },
        "edition": "v1.22 • January 2026",
        "kind": "facility-operator-handbook",
        "completePublication": true,
        "publisherRole": "facility"
      }
    ],
    "notes": "The Cornell book is an installation supplement; a full exact manufacturer handbook was not established."
  },
  "02-07": {
    "handbooks": [
      {
        "completePublication": true,
        "configurationCoverage": "model-variants",
        "edition": "P/N 10070119F15 • December 7, 2011 revision",
        "kind": "operator-manual",
        "modelCoverage": "includes-model",
        "publisher": "Laurell Technologies",
        "render": "link-only",
        "rights": "Laurell requires written permission to reproduce or distribute the manual. Open the UCSB source; no local copy is presented.",
        "scope": "Complete OEM WS-650 series manual, including the 650 controller and interlocks. It is not specific to the -23NPPB installation or the virtual 1.75-inch chuck. Archived by UCSB BioPACIFIC MIP.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "coverPdfPage": 1,
          "directHttpStatus": 200,
          "lastPrintedPage": "84",
          "method": "verified-original-cover-numbered-pages-and-appendix",
          "pages": 84,
          "sha256": "b6a410a473b62254d48346c41f8ccbbb417a6206e2b64e5403aa7c68b873b548",
          "sourceHost": "bpm-wiki.cnsi.ucsb.edu",
          "sourceLabel": "WS-650 Series: Operations Manual"
        },
        "sourceUrl": "https://bpm-wiki.cnsi.ucsb.edu/doku.php?do=&id=spin_coater#reference_documentation",
        "title": "WS-650 Series: Operations Manual",
        "url": "https://bpm-wiki.cnsi.ucsb.edu/lib/exe/fetch.php?media=tools%3Aspincoater%3Aws_650_operation_manual.pdf"
      }
    ],
    "model": "Laurell WS-650Mz",
    "notes": "Selected model: WS-650Mz-23NPPB. The verified handbook covers the WS-650 series; installed options and calibration require separate evidence.",
    "photos": [
      {
        "configurationCoverage": "reference-installation",
        "imageOrigin": "facility-photograph",
        "modelCoverage": "exact-model",
        "publisher": "Montana State University Microfabrication Facility",
        "render": "link-only",
        "rights": "Publisher source only; no photo redistribution permission was verified.",
        "scope": "The nameplate and Montana State inventory confirm the exact WS-650Mz-23NPPB model selected for this station. The photo does not verify its chuck.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "method": "verified-publisher-identified-photograph",
          "modelEvidenceUrl": "https://mmf.montana.edu/about/equipment/lithography/",
          "sha256": "b5436f2f2f2692cf0d9aeb86b383ae99e96785d070f8e0d53dc0cb43bde07896",
          "sourceHost": "mmf.montana.edu",
          "sourceLabel": "Laurell WS-650Mz-23NPPB at Montana State"
        },
        "sourceUrl": "https://mmf.montana.edu/about/equipment/lithography/laurel-spin-coater.html",
        "title": "Laurell WS-650Mz-23NPPB at Montana State",
        "url": "https://mmf.montana.edu/images/equipment/Laurell%20Spin%20Coater.png"
      },
      {
        "configurationCoverage": "different-installation",
        "imageOrigin": "facility-photograph",
        "modelCoverage": "exact-model",
        "publisher": "UBC Conconi Family Biodevice Foundry",
        "render": "link-only",
        "rights": "Publisher source only; no photo redistribution permission was verified.",
        "scope": "Independent exact-model photo showing the open lid and bowl. This is a different installation, not evidence for Montana State’s chuck or controller settings.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "method": "verified-publisher-identified-photograph",
          "sha256": "e6c55917bce7d3b20e72d4126e354b1586af526f48033fa962fc27a1af96663c",
          "sourceHost": "biodevicefoundry.bme.ubc.ca",
          "sourceLabel": "Laurell WS-650Mz-23NPPB with open lid at UBC"
        },
        "sourceUrl": "https://biodevicefoundry.bme.ubc.ca/equipment/laurell-ws-650mz-23nppb-spin-coater/",
        "title": "Laurell WS-650Mz-23NPPB with open lid at UBC",
        "url": "https://biodevicefoundry.bme.ubc.ca/assets/images/responsive/equipment/laurell%20spin%20coater-800.jpg"
      }
    ]
  },
  "02-10": {
    "handbooks": [],
    "model": "SUSS Delta12AQ",
    "notes": "No public manufacturer operator handbook for the SUSS Delta12AQ was verified. NIST’s equipment specifications are reference material, not a handbook. Manuals for the Delta 6 or Delta10TT are not substitutes.",
    "photos": [
      {
        "configurationCoverage": "reference-installation",
        "credit": "NIST NanoFab image gallery; no individual photographer listed",
        "imageOrigin": "facility-photograph",
        "licenseUrl": "https://www.nist.gov/copyrights-disclaimers",
        "modelCoverage": "exact-model",
        "publisher": "National Institute of Standards and Technology",
        "render": "link-only",
        "rights": "Credit: NIST NanoFab. Use the official NIST image source. The earlier resized WebP has not been recovered here; no local copy is presented.",
        "scope": "Actual NIST NanoFab Delta12AQ cassette-to-cassette installation. NIST lists a 200 mm maximum wafer diameter for this installation; the dry virtual exercise uses a 150 mm wafer.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "method": "verified-agency-photograph-and-equipment-record",
          "sha256": "a43416202f2e50ef989f8f5c1e934b4bf1c859ba732b32eab65f1517f58275f0",
          "sourceHost": "nist.gov",
          "sourceLabel": "SUSS Delta12AQ at NIST NanoFab"
        },
        "sourceUrl": "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-suss-microtec-delta12aq-automated-resist-developer",
        "title": "SUSS Delta12AQ at NIST NanoFab",
        "url": "https://www.nist.gov/image/sussdelta12jpg"
      }
    ]
  },
  "05-01": {
    "model": "Bruker DektakXT manual XY with enclosure and 1 µm radius stylus",
    "photos": [
      {
        "title": "DektakXT manual XY stage at Caltech",
        "publisher": "Caltech Molecular Materials Research Center",
        "url": "https://mmrc.caltech.edu/DektakXT/pictures/Dektak%20Stage.jpg",
        "scope": "Installed manual XY positioner documented by Caltech. The image does not verify its stylus radius or match every assembly option.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "partial-configuration",
        "rights": "Source link only. No redistribution permission was established for this audience.",
        "sourceUrl": "https://mmrc.caltech.edu/DektakXT/Manuals/DektakXT%20User%20Manual.pdf#page=2",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "mmrc.caltech.edu",
          "sourceLabel": "DektakXT manual XY stage at Caltech",
          "checked": "2026-12-02"
        },
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "DektakXT Stylus Profiler User Manual",
        "publisher": "Bruker",
        "url": "https://mmrc.caltech.edu/DektakXT/Manuals/User%20Manual%20Dektak%202011-05-31.pdf",
        "scope": "Original Bruker operator volume, archived at Caltech. Options shown are not proof of the selected installed positioner or of any installed 1 µm tip.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Bruker’s copyright notice restricts republication. The Caltech copy is linked, not displayed locally.",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "mmrc.caltech.edu",
          "sourceLabel": "DektakXT Stylus Profiler User Manual",
          "checked": "2026-12-02",
          "pages": 83
        },
        "edition": "980-365 • May 31, 2011",
        "kind": "operator-manual",
        "completePublication": true
      }
    ],
    "notes": "The manual-stage photograph, the OEM operating publication, and the 1 µm virtual stylus are separate claims."
  },
  "06-09": {
    "handbooks": [
      {
        "completePublication": true,
        "configurationCoverage": "model-variants",
        "edition": "Publication 1200-01 • V3.923 • April 6, 2016",
        "kind": "operator-manual",
        "modelCoverage": "includes-model",
        "publisher": "New Era Pump Systems",
        "render": "link-only",
        "rights": "New Era reserves copyright in the manual. OEM and NIST copies are links only.",
        "scope": "Complete New Era one-channel NE-1000 manual for the named base model. The edition does not establish which firmware shipped with the 2008 Rev A chassis. The NIST source links to the identical OEM PDF.",
        "sourceAudit": {
          "alternateArchiveUrl": "https://www.nist.gov/document/syringeone-programmable-syringe-pump-user-manual",
          "checked": "2026-12-02",
          "coverPdfPage": 1,
          "directHttpStatus": 200,
          "lastPrintedPage": "50",
          "method": "verified-original-cover-and-byte-identical-agency-archive",
          "pages": 55,
          "sameEditionArchiveSha256": "cc8e7918ce93cd67a37ac12f1868d3091b54534abeda29d948dd76844d83bb66",
          "sha256": "cc8e7918ce93cd67a37ac12f1868d3091b54534abeda29d948dd76844d83bb66",
          "sourceHost": "syringepump.com",
          "sourceLabel": "NE-1000 Family of Programmable Syringe Pumps: User’s Manual"
        },
        "sourceUrl": "https://www.nist.gov/document/syringeone-programmable-syringe-pump-user-manual",
        "title": "NE-1000 Family of Programmable Syringe Pumps: User’s Manual",
        "url": "https://www.syringepump.com/download/NE-1000%20Syringe%20Pump%20User%20Manual.pdf"
      }
    ],
    "model": "New Era NE-1000 Rev A (bare chassis)",
    "notes": "The 2008 Rev A OEM drawing provides the bare-case dimensions and nominal mechanical travel. It does not validate the installed usable stroke or the dry exercise’s authored display limits.",
    "photos": [
      {
        "configurationCoverage": "partial-configuration",
        "imageOrigin": "publisher-photograph",
        "modelCoverage": "exact-model",
        "publisher": "New Era Pump Systems",
        "render": "link-only",
        "rights": "OEM source only; no photo redistribution permission was verified.",
        "scope": "OEM photo of the red NE-1000-US (SyringeONE), with syringe and fixtures attached. It identifies the base model, not a verified Rev A bare case.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "method": "source-gallery-or-published-photo",
          "sourceHost": "syringepump.com",
          "sourceLabel": "New Era NE-1000 single-channel pump, assembled",
          "variantDrawingSha256": "e544c48851a11419d48e00dc5770851566f8a35c9d8a3dcb5923d7e5f53f8ada",
          "variantEvidenceUrl": "https://www.syringepump.com/download/NE-1000%20SINGLE%20SYRINGE%20PUMP%20Rev%20A.pdf"
        },
        "sourceUrl": "https://www.syringepump.com/NE-1000.php",
        "title": "New Era NE-1000 single-channel pump, assembled",
        "url": "https://www.syringepump.com/NE-1000.php"
      },
      {
        "configurationCoverage": "different-installation",
        "imageOrigin": "facility-photograph",
        "modelCoverage": "includes-model",
        "publisher": "National Institute of Standards and Technology",
        "render": "link-only",
        "rights": "NIST source linked with attribution; this alternate configuration is not copied into the viewer.",
        "scope": "NIST’s mounted red single-channel SyringeONE with fixture hardware. This is a separate installation, not a verified Rev A bare chassis.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "method": "verified-publisher-identified-photograph",
          "sha256": "2c32bac43a4a262473419008746f350fc5d16ffd13b19824862c8f3da83dfc79",
          "sourceHost": "nist.gov",
          "sourceLabel": "NIST SyringeONE installation, alternate configuration"
        },
        "sourceUrl": "https://www.nist.gov/laboratories/tools-instruments/syringeone-programmable-syringe-pump",
        "title": "NIST SyringeONE installation, alternate configuration",
        "url": "https://www.nist.gov/sites/default/files/images/2020/02/06/syringe%20pump%20injector.jpg"
      }
    ]
  },
  "09-01": {
    "handbooks": [
      {
        "completePublication": true,
        "edition": "Revision 6.6 • May 14, 2025",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "publisher": "Gamry Instruments",
        "render": "link-only",
        "rights": "Gamry reserves copyright and restricts reproduction. Open the manufacturer’s PDF; no local copy is presented.",
        "scope": "Complete OEM Reference 600+ operator manual, not the Reference 600 or the newer 620. The vendor filename says 6.5; the cover identifies this PDF as Revision 6.6.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "coverPdfPage": 1,
          "directHttpStatus": 200,
          "method": "verified-manufacturer-cover-and-copyright",
          "pages": 92,
          "rightsPdfPage": 4,
          "sha256": "f95e5c84d221427ef26177199221a50e76300b12fc1514e59867a6f4f1a3ce52",
          "sourceHost": "gamry.com",
          "sourceLabel": "Reference 600+ Operator’s Manual"
        },
        "sourceUrl": "https://www.gamry.com/support-2/legacy-devices/reference-600plus-legacy/",
        "title": "Reference 600+ Operator’s Manual",
        "url": "https://www.gamry.com/assets/Uploads-v2/Reference-600%2BOperators-Manual-v6.5.pdf"
      }
    ],
    "model": "Gamry Reference 600+ (legacy reference; 620 successor)",
    "photos": [
      {
        "imageOrigin": "publisher-photograph",
        "modelCoverage": "exact-model",
        "publisher": "Gamry Instruments",
        "render": "link-only",
        "rights": "No permission to republish this asset was verified. Open the publisher or archive source.",
        "scope": "Legacy Reference 600+ product entry.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "method": "source-gallery-or-published-photo",
          "sourceHost": "gamry.com",
          "sourceLabel": "Reference 600+ legacy model photograph"
        },
        "sourceUrl": "https://www.gamry.com/support-2/legacy-devices/reference-600plus-legacy/",
        "title": "Reference 600+ legacy model photograph",
        "url": "https://www.gamry.com/support-2/legacy-devices/reference-600plus-legacy/"
      }
    ]
  },
  "09-02": {
    "handbooks": [
      {
        "completePublication": true,
        "configurationCoverage": "model-variants",
        "edition": "B1500-90000 • Edition 15 • May 2015",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "publisher": "Keysight Technologies",
        "render": "link-only",
        "rights": "Keysight’s copyright notice requires written consent for reproduction. The OEM guide is linked, not embedded.",
        "scope": "The University of Pittsburgh hosts the complete Edition 15 OEM guide. It identifies the B1500A and the B1517A HRSMU and B1520A MFCMU as supported plug-ins, not proof of the pictured unit’s configuration. For a newer revision, use the Keysight source.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "coverPdfPage": 1,
          "directHttpStatus": 200,
          "method": "verified-original-cover-imprint-and-complete-university-copy",
          "pages": 212,
          "rightsPdfPage": 2,
          "sha256": "43f049ad48c051028914004ef82a0e7dace2eda284ed34620af1a14e51a546e4",
          "sourceHost": "fullertonlab.pitt.edu",
          "sourceLabel": "B1500A Semiconductor Device Analyzer User’s Guide"
        },
        "sourceUrl": "https://www.keysight.com/us/en/assets/9018-01850/user-manuals/9018-01850.pdf",
        "title": "B1500A Semiconductor Device Analyzer User’s Guide",
        "url": "https://www.fullertonlab.pitt.edu/sites/default/files/Keysight_B1500A_Manual.pdf"
      }
    ],
    "model": "Keysight B1500A · B1517A HRSMU and B1520A MFCMU",
    "notes": "The direct archive is the May 2015 edition. Use the manufacturer’s source for a newer edition; its download page may ask for registration.",
    "photos": [
      {
        "configurationCoverage": "partial-configuration",
        "imageOrigin": "publisher-photograph",
        "modelCoverage": "exact-model",
        "publisher": "Keysight Technologies",
        "render": "link-only",
        "rights": "Photo appears in Keysight’s copyrighted configuration guide. Open the source only; no photo is copied.",
        "scope": "The original Keysight configuration guide shows the exact B1500A mainframe. This exterior photograph does not establish which rear slots hold the B1517A HRSMU and B1520A MFCMU.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "configurationPdfPage": 3,
          "directHttpStatus": 200,
          "guideNumber": "5992-2417EN",
          "method": "verified-manufacturer-configuration-guide-cover-photograph",
          "photoPdfPage": 1,
          "sha256": "7cce3bec724dcd5e26485156a7ae7d378bcb34c0c7ccd3f5f31e74ad0c9dafb2",
          "sourceHost": "keysight.com",
          "sourceLabel": "Keysight B1500A mainframe, front three-quarter view"
        },
        "sourceUrl": "https://www.keysight.com/us/en/products/parameter-device-analyzers-curve-tracer/precision-current-voltage-analyzers/b1500a-semiconductor-device-parameter-analyzer",
        "title": "Keysight B1500A mainframe, front three-quarter view",
        "url": "https://www.keysight.com/content/dam/keysight/en/doc/ungate/configuration-guides/5992-2417.pdf#page=1"
      }
    ]
  },
  "09-05": {
    "handbooks": [
      {
        "completePublication": true,
        "configurationCoverage": "model-variants",
        "edition": "070-2756-00 • March 1979 first printing • September 1981 revision",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "publisher": "Tektronix",
        "render": "link-only",
        "rights": "Original copyright notice and Tektronix’s conditional historical-copy policy apply. The archive scan is linked, not redistributed.",
        "scope": "Original Tektronix operator scan for the 465B, with a separate section for the optional DM44 and later change notices. The modeled standard 465B has no DM44.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "coverPdfPage": 1,
          "directHttpStatus": 200,
          "lastPrintedPage": "108",
          "method": "verified-original-cover-numbered-operators-manual-and-change-inserts",
          "pages": 144,
          "sha256": "e03299c4d0f0abe295a6b0435535a13827505a0e3c54f7979e5bba0afc7a2267",
          "sourceHost": "w140.com",
          "sourceLabel": "465B Oscilloscope and DM44: Operators’ Instruction Manual"
        },
        "sourceUrl": "https://w140.com/tekwiki/wiki/465B",
        "title": "465B Oscilloscope and DM44: Operators’ Instruction Manual",
        "url": "https://w140.com/tekwiki/images/7/72/070-2756-00.pdf"
      },
      {
        "completePublication": true,
        "edition": "070-2757-00 • Tektronix download record August 12, 2016",
        "kind": "service-manual",
        "modelCoverage": "exact-model",
        "publisher": "Tektronix",
        "render": "link-only",
        "rights": "Still available from Tektronix, so its historical redistribution license does not apply to this manual. Open the publisher record only.",
        "scope": "Tektronix’s broader 070-2757-00 instruction and service volume. The manufacturer lists it as a separate download; check serial applicability. For everyday scope controls, start with the operator manual above.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "declaredPdfBytes": 209639536,
          "directPdfHeaderStatus": 200,
          "method": "verified-separate-manufacturer-instruction-and-service-publication",
          "sourceHost": "tek.com",
          "sourceLabel": "465B Instruction Manual: operating and service reference"
        },
        "title": "465B Instruction Manual: operating and service reference",
        "url": "https://www.tek.com/en/manual/465b-instruction-manual"
      }
    ],
    "model": "Tektronix 465B cabinet / standard CRT",
    "notes": "Standard CRT cabinet without the optional DM44. The operator and service publications are separate sources; neither is copied into the viewer.",
    "photos": [
      {
        "configurationCoverage": "partial-configuration",
        "imageOrigin": "publisher-photograph",
        "modelCoverage": "exact-model",
        "publisher": "Skycraft Surplus",
        "render": "link-only",
        "rights": "Original gallery only. No redistribution permission for the photographs was verified.",
        "scope": "Original gallery photographs show the readable 465B badge, standard CRT and cabinet, with no DM44 mounted. Serial number and internal options are not established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "directHttpStatus": 200,
          "method": "verified-original-gallery-and-readable-model-badge",
          "sourceHost": "skycraftsurplus.com",
          "sourceLabel": "Tektronix 465B with standard CRT, cabinet and controls"
        },
        "sourceUrl": "https://skycraftsurplus.com/products/465b-tektronix-analog-oscilloscope-100mhz.html",
        "title": "Tektronix 465B with standard CRT, cabinet and controls",
        "url": "https://skycraftsurplus.com/products/465b-tektronix-analog-oscilloscope-100mhz.html"
      },
      {
        "title": "Tektronix 465B front panel (Alex P. Kok photograph)",
        "publisher": "Alex P. Kok / Wikimedia Commons",
        "credit": "Photo: Alex P. Kok",
        "url": "https://commons.wikimedia.org/wiki/File:Oscilloscope_Tektronix_456B_IMG_7953.jpg",
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Oscilloscope_Tektronix_456B_IMG_7953.jpg",
        "scope": "Front view of one physical Tektronix 465B. The Commons caption says 456B, but the engraved badge visibly reads 465 B. This photograph does not establish the simulator’s configuration or operation.",
        "rights": "Alex P. Kok’s own photograph, CC BY-SA 4.0. Reuse requires attribution and a license link; redistributed adaptations carry the same or a compatible license and disclose changes.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "imageOrigin": "author-photograph",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "commons.wikimedia.org",
          "method": "artist original and source license verified; actual 465 B badge examined in original JPEG",
          "sourceLabel": "Tektronix 465B front panel (Alex P. Kok photograph)",
          "evidence": "Own work explicitly credited to Alex P. Kok. Full front photo bears 465 B, correcting the source caption’s swapped digits. Original SHA-1 matches Commons structured data. Exact pictured unit only; no configuration claims.",
          "rightsEvidence": [
            "https://commons.wikimedia.org/w/index.php?title=File:Oscilloscope_Tektronix_456B_IMG_7953.jpg&oldid=1255027760",
            "https://creativecommons.org/licenses/by-sa/4.0/"
          ]
        }
      }
    ]
  },
  "10-10": {
    "model": "Open Ephys Acquisition Board Gen 3",
    "photos": [
      {
        "title": "Open Ephys Gen 3 acquisition board rear connection panel",
        "publisher": "Open Ephys & Contributors",
        "url": "https://raw.githubusercontent.com/open-ephys/acq-board-docs/ffa911a010364b939a11292875ef5698c73cb003/source/_static/images/usermanual/generations/acq_board_back_gen3.png",
        "scope": "The manufacturer project documentation identifies the Gen 3 rear panel. This is an original-project photo, not a live or attached instrument.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "partial-configuration",
        "rights": "Credit: Open Ephys & Contributors. CC BY-SA 4.0. The source is linked; no local image was restored.",
        "sourceUrl": "https://open-ephys.github.io/acq-board-docs/User-Manual/Generations-differences.html",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "raw.githubusercontent.com",
          "sourceLabel": "Open Ephys Gen 3 acquisition board rear connection panel",
          "checked": "2026-12-02"
        },
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Acquisition Board Docs: Getting Started",
        "publisher": "Open Ephys & Contributors",
        "url": "https://open-ephys.github.io/acq-board-docs/User-Manual/index.html",
        "scope": "Publisher’s original Getting Started section, with generation comparisons and setup chapters. It does not include every Acquisition Board publication.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Open Ephys & Contributors, CC BY-SA 4.0. Use the publisher’s original guide. The previous 32-page local edition is not restored.",
        "sourceAudit": {
          "method": "recovered-review-and-older-preserved-project-reference",
          "sourceHost": "open-ephys.github.io",
          "sourceLabel": "Acquisition Board Docs: Getting Started",
          "checked": "2026-12-02"
        },
        "kind": "web-manual",
        "completePublication": true
      }
    ],
    "notes": "The original online guide is available. No local manual pages or chapter buttons are advertised in the recovered dossier."
  },
  "13-07": {
    "handbooks": [
      {
        "completePublication": true,
        "configurationCoverage": "model-variants",
        "edition": "Version 16216032 • September 2010 • Revision 0.0",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "publisher": "Leica Microsystems",
        "render": "link-only",
        "rights": "The Leica copyright notice and foreword restrict reproduction; the official university copy is linked, not embedded.",
        "scope": "Complete Leica original operating manual from the USTC instrumentation archive. It covers the UC7 and its display options, not a particular installed UC7i serial.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "coverPdfPage": 1,
          "directHttpStatus": 200,
          "method": "verified-original-cover-imprint-and-complete-university-copy",
          "pages": 62,
          "sha256": "c89e370cbc70c20c541716fd82203862c800d9eef522dbe5912ef8bdaac1ec5f",
          "sourceHost": "lifetech.ustc.edu.cn",
          "sourceLabel": "Leica EM UC7 Operating Manual"
        },
        "title": "Leica EM UC7 Operating Manual",
        "url": "https://lifetech.ustc.edu.cn/uploads/tinsfile/1618556493oecpe.pdf"
      }
    ],
    "model": "Leica EM UC7",
    "photos": [
      {
        "configurationCoverage": "partial-configuration",
        "imageOrigin": "facility-photograph",
        "modelCoverage": "exact-model",
        "publisher": "George Washington University Nanofabrication and Imaging Center",
        "render": "link-only",
        "rights": "GWU reserves rights to its website media; open the original facility source.",
        "scope": "GWU documents the UC7, M80 with ErgoWedge, and 10.4-inch advanced touchscreen. *Those options match the UC7i configuration; the installed suffix and serial number are not independently verified.*",
        "sourceAudit": {
          "checked": "2026-12-02",
          "method": "verified-base-model-and-inferred-configuration",
          "sha256": "7216ea66a0857cde4e9c30a4642d85420cf07fe16fd803d8de6200c24ed2a468",
          "sourceHost": "nic.gwu.edu",
          "sourceLabel": "Leica EM UC7 with M80 and 10.4-inch controls at GWU",
          "variantEvidenceUrl": "https://www.jeol.co.jp/products/scientific/tem_peripherals/UC7.html"
        },
        "sourceUrl": "https://nic.gwu.edu/leica-em-uc7-ultramicrotome",
        "title": "Leica EM UC7 with M80 and 10.4-inch controls at GWU",
        "url": "https://nic.gwu.edu/leica-em-uc7-ultramicrotome"
      }
    ]
  },
  "02-03": {
    "model": "Heidelberg Instruments MLA 150",
    "photos": [
      {
        "title": "Heidelberg MLA 150 at NIST NanoFab",
        "publisher": "National Institute of Standards and Technology",
        "url": "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-heidelberg-mla150-maskless-aligner",
        "scope": "Photograph on NIST’s exact model equipment record. The dual-wavelength installation does not establish this simulation’s 405 nm, manual-load Write Mode II configuration.",
        "imageOrigin": "facility-photograph",
        "configurationCoverage": "different-installation",
        "modelCoverage": "exact-model",
        "credit": "NIST NanoFab equipment page",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.nist.gov",
          "evidence": "NIST captions the equipment photograph with the exact MLA150 model and describes the facility dual-laser system."
        }
      },
      {
        "title": "MLA 150 autoloader at NIST (alternate configuration)",
        "publisher": "National Institute of Standards and Technology (NIST)",
        "credit": "Photo: NIST",
        "url": "https://www.nist.gov/image/heidelberg-mla-150-maskless-aligner-autoloader",
        "sourceUrl": "https://www.nist.gov/image/heidelberg-mla-150-maskless-aligner-autoloader",
        "scope": "The same Heidelberg Instruments MLA 150 model in NIST’s autoloading installation. This is not the room’s 405 nm manual-load setup and does not establish its accessories or controls.",
        "rights": "Credit: NIST. NIST permits redistribution of unmarked material with source credit requested. No agency or manufacturer endorsement is implied.",
        "licenseUrl": "https://www.nist.gov/copyrights-disclaimers",
        "render": "link-only",
        "imageOrigin": "facility-photograph",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "nist.gov",
          "method": "official NIST credited image and separate exact installation records",
          "evidence": "NIST’s original gallery item and installed-instrument page both credit NIST and name this MLA 150 autoloader. NIST maintains a separate MLA 150 listing without the autoloader designation. The room’s documented manual-load configuration and its current reference remain unchanged.",
          "delivery": "HTTP 200, full JPEG 819×615, uncropped, no rescale in local WebP candidate.",
          "rightsEvidence": [
            "https://www.nist.gov/image/heidelberg-mla-150-maskless-aligner-autoloader",
            "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-heidelberg-mla-150-maskless-aligner-autoloader",
            "https://www.nist.gov/copyrights-disclaimers"
          ],
          "originalSha256": "10de418f470b2e251ee5a89959b10d5a696e8e8baf9a1460c8fb341ecf15dc37"
        }
      }
    ],
    "handbooks": [
      {
        "title": "MLA 150 Operator’s Guide",
        "publisher": "Heidelberg Instruments Mikrotechnik GmbH",
        "url": "https://www.bu.edu/photonics/files/2024/02/User_manual-MLA-150-01613.pdf",
        "edition": "HI-01613-UG03 · Rev. 4 · September 2023",
        "kind": "operator-manual",
        "scope": "Manufacturer operator guide hosted by Boston University Photonics Center. It covers the MLA 150; installation options and the selected write mode vary.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "custodian": "Boston University Photonics Center",
        "rights": "Heidelberg Instruments retains reproduction rights. Open the Boston University copy; nothing is embedded.",
        "render": "link-only",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.bu.edu",
          "evidence": "PDF cover and legal page confirm title, author, document number, revision and date. The 173-page file includes its main chapters and closing material.",
          "pdfPages": 173,
          "editionPdfPage": 2
        }
      }
    ],
    "notes": "The exact cabinet photo and dated operator guide do not prove a particular as-installed laser or write mode."
  },
  "05-11": {
    "model": "Thermo Scientific Nicolet iS50 · built-in diamond ATR, no ABX",
    "photos": [
      {
        "title": "Nicolet iS50 with built-in diamond ATR at George Mason",
        "publisher": "George Mason University Nanofabrication Facility",
        "url": "https://nff.gmu.edu/thermo-fisher-nicolet-is50-ftir-spectrometer/",
        "scope": "The institution identifies the built-in diamond ATR and supplies its instrument photograph. Whether an automated beamsplitter exchanger (ABX) is installed is unverified.",
        "imageOrigin": "facility-photograph",
        "configurationCoverage": "accessory-match-other-options-unverified",
        "modelCoverage": "exact-model",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "nff.gmu.edu",
          "evidence": "The facility title identifies the exact iS50; its description identifies built-in diamond ATR, and the page links FTIR-Pic.jpg."
        }
      }
    ],
    "handbooks": [
      {
        "title": "Nicolet iS50 User Guide",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://knowledge1.thermofisher.com/Molecular_Spectroscopy/Fourier_Transform_FT_Infrared_IR_and_Near_Infrared_NIR/Nicolet_Spectrometers/Nicolet_iS50_Spectrometer/269-2750_-_Nicolet_iS50_User_Guide",
        "edition": "269-275000 · Rev. D",
        "kind": "operator-manual",
        "scope": "Manufacturer’s user-guide publication page for the base spectrometer. It links the manual attachment. For the built-in ATR use the separate module guide. Direct PDF delivery was not verified; the link opens the publisher’s guide page.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": null,
        "publisherRole": "manufacturer",
        "access": "manufacturer-publication-page",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "knowledge1.thermofisher.com",
          "evidence": "Thermo Fisher lists the attachment, Rev. D and 2021-12-14 last modified date. Duke SMIF identifies it as the main-sample-compartment guide. Signed PDF delivery was not verified here; link goes to the permanent OEM page.",
          "attachmentListed": "2021-12-14",
          "attachmentFetched": false
        }
      },
      {
        "title": "Nicolet iS50 ATR Module User Guide",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://knowledge1.thermofisher.com/Molecular_Spectroscopy/Fourier_Transform_FT_Infrared_IR_and_Near_Infrared_NIR/Nicolet_Spectrometers/Nicolet_iS50_Spectrometer/269-2775_-_Nicolet_iS50_ATR_Module_User_Guide",
        "edition": "269-277500 · Rev. A",
        "kind": "module-user-guide",
        "scope": "Official built-in ATR module supplement, not the complete base spectrometer guide or proof of other installed accessories. Direct PDF delivery was not verified; the link opens the publisher’s guide page.",
        "modelCoverage": "exact-accessory",
        "configurationCoverage": "built-in-atr-module",
        "completePublication": null,
        "publisherRole": "manufacturer",
        "access": "manufacturer-publication-page",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "knowledge1.thermofisher.com",
          "evidence": "Official model/module, attachment and Rev. A are confirmed. Duke links this edition for its built-in diamond ATR. Signed CDN attachment was not verified; link goes to the OEM page.",
          "attachmentListed": "2021-12-14",
          "attachmentFetched": false
        }
      }
    ],
    "notes": "The built-in ATR is distinct from the Smart-iTR installed at some facilities. The photo does not prove that ABX is absent."
  },
  "07-03": {
    "model": "Nikon ECLIPSE Ts2-FL · DS-Fi3 camera, 0.63× relay",
    "photos": [
      {
        "title": "Nikon Ts2-FL and DS-Fi3 at Nikon Imaging Centre Singapore",
        "publisher": "Nikon Imaging Centre Singapore",
        "url": "https://www.nikonimagingcentre.com.sg/wp-content/uploads/2023/12/ECLIPSE-Ts2FL-DS-Fi3.jpg",
        "scope": "Model-matched stand and camera. The photograph does not establish the relay magnification, objectives or mounted filter set.",
        "imageOrigin": "facility-photograph",
        "configurationCoverage": "stand-and-camera-only",
        "modelCoverage": "exact-model",
        "sourceUrl": "https://www.nikonimagingcentre.com.sg/equipment/",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.nikonimagingcentre.com.sg",
          "evidence": "The facility equipment heading and description identify Ts2-FL and DS-Fi3; its original image filename corroborates both."
        }
      }
    ],
    "handbooks": [
      {
        "title": "ABIF facility guide: Nikon ECLIPSE Ts2-FL",
        "publisher": "NTU / Advanced Bioimaging Facility",
        "url": "https://www.nobic.sg/ABIF/NikonTs2_Manual.html",
        "edition": "Facility web guide · revision not listed",
        "kind": "facility-sop",
        "scope": "Installation instructions and photographs for the Ts2-FL. This facility has a DS-Qi2, so its camera controls are not the DS-Fi3 procedure. Not a Nikon factory handbook.",
        "modelCoverage": "exact-stand-adjacent-camera",
        "configurationCoverage": "different-installation",
        "completePublication": true,
        "publisherRole": "facility",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.nobic.sg",
          "evidence": "The institutional guide names the Ts2-FL stand and explicitly labels the DS-Qi2 camera; the link opens the facility web publication."
        }
      }
    ],
    "notes": "Neither the matched photograph nor the other facility’s guide verifies the virtual 0.63× relay. No factory operator manual was added."
  },
  "09-09": {
    "model": "Keysight E36313A, standard USB + LAN triple-output supply",
    "photos": [
      {
        "title": "Keysight E36313A instrument photograph",
        "publisher": "Keysight Technologies",
        "url": "https://www.keysight.com/content/dam/keysight/en/img/prd/generators-sources-power/power-supplies/bench/36300/E36313A-TRANSP-1600x900.png",
        "scope": "Exact chassis and front panel. This view does not establish the presence of optional rear GPIB.",
        "imageOrigin": "manufacturer-product-photograph",
        "configurationCoverage": "front-chassis-only",
        "modelCoverage": "exact-model",
        "sourceUrl": "https://www.keysight.com/us/en/product/E36313A/160w-triple-output-power-supply-6v-10a-2x-25v-2a.html",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.keysight.com",
          "evidence": "The manufacturer photo asset and associated product page identify E36313A, not a sibling E36311A or E36312A."
        }
      }
    ],
    "handbooks": [
      {
        "title": "E36300 Series Programmable DC Power Supplies User’s Guide",
        "publisher": "Keysight Technologies",
        "url": "https://www.keysight.com/pl/en/assets/9018-04576/user-manuals/9018-04576.pdf",
        "edition": "E36311-90001 · Edition 6 · October 2023",
        "kind": "operator-manual",
        "scope": "Official English/French series guide with distinct E36313A instructions. GPIB is optional, not part of this room’s selected USB + LAN configuration.",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "rights": "Keysight retains publication rights. Open the original linked manual; nothing is embedded.",
        "sourceUrl": "https://www.keysight.com/us/en/assets/9018-04576/user-manuals/9018-04576.pdf",
        "render": "link-only",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.keysight.com",
          "evidence": "Live OEM PDF has 221 pages. Its edition page confirms the document number/version/date; contents and model-specific sections explicitly identify E36313A.",
          "pdfPages": 221,
          "editionPdfPage": 5
        }
      }
    ],
    "notes": "Use the locale path for an actual PDF; the U.S. asset path yields an HTML publication page. Family coverage does not imply fitted GPIB."
  },
  "10-01": {
    "model": "Molecular Devices Axon MultiClamp 700B",
    "photos": [
      {
        "title": "Axon MultiClamp 700B manufacturer instrument photograph",
        "publisher": "Molecular Devices",
        "url": "https://www.moleculardevices.com/en/assets/customer-breakthrough/dd/cns/university-of-texas-medical-branch",
        "scope": "Open the image labeled MultiClamp 700B Microelectrode Amplifier in the hardware section. This manufacturer photo is not the featured laboratory’s exact rack or the installed CV-7B options.",
        "imageOrigin": "manufacturer-product-photograph",
        "configurationCoverage": "amplifier-unit-only",
        "modelCoverage": "exact-model",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.moleculardevices.com",
          "evidence": "Molecular Devices labels the exact photo separately from Digidata 1550B and pCLAMP pictures."
        }
      }
    ],
    "handbooks": [
      {
        "title": "MultiClamp 700B: Theory and Operation",
        "publisher": "Axon Instruments / Molecular Devices",
        "url": "https://neurophysics.ucsd.edu/Manuals/Axon%20Instruments/MultiClamp_700B.pdf",
        "edition": "2500-0157 · Rev. D · March 2005",
        "kind": "operator-manual",
        "scope": "Original model-specific manufacturer manual hosted by UC San Diego. Print-era software screenshots do not establish current Commander behavior or exact station accessories.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "custodian": "University of California San Diego",
        "rights": "Axon Instruments / Molecular Devices retains reproduction rights. Open the institutional copy; nothing is embedded.",
        "render": "link-only",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "neurophysics.ucsd.edu",
          "evidence": "Cover verifies author, instrument, part/version/date; the 174-page copy reaches the final index.",
          "pdfPages": 174,
          "editionPdfPage": 1
        }
      }
    ],
    "notes": "Original complete publication, not a community rewrite or a claim about current software."
  },
  "11-08": {
    "model": "Hamamatsu ORCA-Flash4.0 V3 C13440-20CU (exterior reference)",
    "photos": [
      {
        "title": "ORCA-Flash4.0 V3 C13440-20CU at Hamamatsu",
        "publisher": "Hamamatsu Photonics",
        "url": "https://www.hamamatsu.com/us/en/product/cameras/cmos-cameras/C13440-20CU.html",
        "scope": "Official C13440-20CU photograph. It is not a photograph of the alternate C13440-20CU01 mount.",
        "imageOrigin": "manufacturer-product-photograph",
        "configurationCoverage": "camera-unit-only",
        "modelCoverage": "exact-model",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.hamamatsu.com",
          "evidence": "Hamamatsu product title, stock code and image alt text each identify C13440-20CU."
        }
      }
    ],
    "handbooks": [
      {
        "title": "ORCA-Flash4.0 V3 Instruction Manual",
        "publisher": "Hamamatsu Photonics K.K.",
        "url": "https://camera.hamamatsu.com/content/dam/hamamatsu-photonics/sites/static/sys/en/manual/C13440-20CU_IM_En.pdf",
        "edition": "A3410301-09 · Version 1.9 · December 2024",
        "kind": "operator-manual",
        "scope": "Official English publication covering C13440-20CU and C13440-20CU01. The latter has a different mount and chassis depth; use the C13440-20CU entries for this station.",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "sourceUrl": "https://www.hamamatsu.com/us/en/product/cameras/cmos-cameras/C13440-20CU.html",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "camera.hamamatsu.com",
          "evidence": "Manufacturer catalog links the manual. Cover states part/version/date, and the ending includes separate model outlines, warranty and final printed contact page 95.",
          "lastPrintedPage": "95"
        }
      }
    ],
    "notes": "Hardware references do not change the revised exterior’s documentary classification."
  },
  "12-01": {
    "model": "ZEISS SteREO Discovery V12",
    "photos": [
      {
        "title": "ZEISS SteREO Discovery.V12 in the Cold Spring Harbor Laboratory photo archive",
        "publisher": "Cold Spring Harbor Laboratory",
        "url": "https://www.cshl.edu/wp-content/uploads/2022/11/CSHL_AR_2015.pdf#page=518",
        "scope": "The PDF opens at a photograph of an operating installation. The body is labeled Discovery.V12; accessory options at Crystal Palace are not established by this black-and-white view.",
        "imageOrigin": "facility-photograph",
        "configurationCoverage": "different-installation",
        "modelCoverage": "exact-model",
        "sourceFormat": "archival-pdf-photo",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.cshl.edu",
          "evidence": "The institutional photograph shows actual in-use hardware with Discovery.V12 and the ZEISS mark legible."
        }
      }
    ],
    "handbooks": [
      {
        "title": "Carl Zeiss SteREO Discovery Operating Manual",
        "publisher": "Carl Zeiss",
        "url": "https://neurophysics.ucsd.edu/Manuals/Zeiss/Discovery%20V8,12,20_m60-2-0012_Aug%202008.pdf",
        "edition": "M60-2-0012 e · Version 4 · 18 July 2008",
        "kind": "operator-manual",
        "scope": "Original English model-family manual archived by UC San Diego. It includes V8, V12 and V20, with labeled V12/V20 controls and technical drawings. It is an older edition.",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "custodian": "University of California San Diego",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "neurophysics.ucsd.edu",
          "evidence": "110-page institutional PDF. Its printed edition page specifies Version 4 and the July date, regardless of the August filename. V12/V20 have distinct subsections, and the file reaches the appendices.",
          "pdfPages": 110,
          "editionPdfPage": 4
        }
      }
    ],
    "notes": "The newer ZEISS 435001-7011-101 Rev. 1 appears in indexed excerpts, but its PDF URL returned 404 on fresh fetch. Keep the archived original until a live newer edition is verified."
  },
  "14-07": {
    "model": "TA Instruments Q50 TGA, standard vertical furnace",
    "photos": [
      {
        "title": "TA Instruments Q50 at the University of Toledo",
        "publisher": "University of Toledo Center for Materials and Sensor Characterization",
        "url": "https://www.utoledo.edu/engineering/cmsc/instruments/tga.html",
        "scope": "The facility shows and names its Q50. The photo alone does not prove its furnace options, balance calibration or sample pan configuration.",
        "imageOrigin": "facility-photograph",
        "configurationCoverage": "different-installation",
        "modelCoverage": "exact-model",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "www.utoledo.edu",
          "evidence": "University equipment heading identifies Q50 and links the instrument photo tga.jpg."
        }
      }
    ],
    "handbooks": [
      {
        "title": "TGA Q Series Getting Started Guide: Q50 and Q500",
        "publisher": "TA Instruments / Waters",
        "url": "https://engineering.tamu.edu/mechanical/_files/_documents/_content-documents/tga-q500.pdf",
        "edition": "Revision K · June 2006",
        "kind": "getting-started-guide",
        "scope": "Original factory guide hosted by Texas A&M. It covers Q50-specific keypad and standard-furnace information despite the filename. This is not the separate software help or a complete operating reference.",
        "modelCoverage": "includes-model",
        "configurationCoverage": "q50-and-q500-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "custodian": "Texas A&M University College of Engineering",
        "render": "link-only",
        "rights": "External source link only. No permission to redistribute or embed was established.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "engineering.tamu.edu",
          "evidence": "Cover identifies Revision K and June 2006. The 72-page publication identifies Q50 separately and refers to online help for operation and theory outside this guide.",
          "pdfPages": 72,
          "editionPdfPage": 1
        }
      }
    ],
    "notes": "Complete Getting Started publication only. No full standalone Q50 software operator handbook was verified."
  },
  "02-08": {
    "model": "CEE 200CBX",
    "photos": [
      {
        "title": "CEE 200CBX coat-bake installation at UCSB",
        "publisher": "UC Santa Barbara California NanoSystems Institute",
        "url": "https://www.cnsi.ucsb.edu/facilities/equipment/cee-200cbx-coat-bake-system",
        "sourceUrl": "https://www.cnsi.ucsb.edu/facilities/equipment/cee-200cbx-coat-bake-system",
        "scope": "Exact legacy 200CBX, with combined spinner, hotplate and controls. This exterior does not establish optional accessories.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "installation-variant-unverified",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://www.cnsi.ucsb.edu/sites/default/files/styles/medium/public/2022-02/CEE-200CBX-Coat-Bake-System.jpg?itok=ubkrnF55",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "cnsi.ucsb.edu",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "MIT facility SOP: Cee 200CBX hotplate and develop station",
        "publisher": "MIT Microsystems Technology Laboratories",
        "url": "https://web.mit.edu/scholvin/www/mq753/Documents/SOP.develop-Brewer.pdf",
        "sourceUrl": "https://web.mit.edu/scholvin/www/mq753/Documents/SOP.develop-Brewer.pdf",
        "scope": "The model line specifies Brewer Science Cee 200CBX. MIT's spinner is used for development and has installation-specific options. Cost Effective Equipment indexes this MIT procedure; it is not a factory manual.",
        "render": "link-only",
        "kind": "facility-sop",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "completePublication": false,
        "publisherRole": "facility",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "web.mit.edu",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified",
          "pages": 2,
          "manufacturerIndex": "https://www.costeffectiveequipment.com/application_library/develop-brewer-hotplate-and-develop-station-standard-operating-procedure/"
        }
      },
      {
        "title": "KU facility SOP: Cee spin coater",
        "publisher": "University of Kansas Nanofabrication Facility",
        "url": "https://nanofab.ku.edu/sites/nanofab/files/files/SOPs/SOP%20for%20BSCee%20Spin%20Coater.pdf",
        "sourceUrl": "https://nanofab.ku.edu/sites/nanofab/files/files/SOPs/SOP%20for%20BSCee%20Spin%20Coater.pdf",
        "scope": "KU identifies its tool as the Cee 200CBX. This one-page SOP covers the spinner side only, not the complete coat-bake system.",
        "render": "link-only",
        "kind": "facility-sop",
        "modelCoverage": "includes-model",
        "configurationCoverage": "different-installation",
        "completePublication": false,
        "publisherRole": "facility",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "nanofab.ku.edu",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified",
          "pages": 1,
          "identityIndex": "https://nanofab.ku.edu/spin-coater-baking-tools"
        }
      }
    ],
    "notes": "No complete Brewer/Cee factory 200CBX manual was verified. The Palace dry cover exercise does not operate this facility tool."
  },
  "02-09": {
    "model": "YES 310TA (EPFL CMi HMDS configuration)",
    "photos": [
      {
        "title": "YES 310TA at EPFL CMi",
        "publisher": "EPFL Center of MicroNanoTechnology",
        "url": "https://www.epfl.ch/research/facilities/cmi/equipment/photolithography/yes-iii-hmds-primer-oven/",
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/equipment/photolithography/yes-iii-hmds-primer-oven/",
        "scope": "Exact EPFL reference installation, not the 58TA or a photograph of the NIST oven. Hidden installed options are not established.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2023/09/YES-310TA-768x1024.jpg",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "epfl.ch",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "NIST NanoFab YES 310TA users manual (facility procedure)",
        "publisher": "National Institute of Standards and Technology, CNST NanoFab",
        "url": "https://www.nist.gov/system/files/documents/2017/05/09/YES_310TA_AdhesionPromoterOven_USERMANUAL_v1.pdf",
        "sourceUrl": "https://www.nist.gov/system/files/documents/2017/05/09/YES_310TA_AdhesionPromoterOven_USERMANUAL_v1.pdf",
        "scope": "The cover says users manual, but this is NIST's procedure for its own 310TA. It is not a YES factory manual or EPFL's installation.",
        "render": "link-only",
        "kind": "facility-sop",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "completePublication": false,
        "publisherRole": "facility",
        "edition": "NIST Version 1.0",
        "rights": "External source link only. Rights specific to this facility PDF and its images were not assessed.",
        "sourceAudit": {
          "sourceHost": "nist.gov",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified"
        }
      }
    ],
    "notes": "EPFL has public equipment notes; its User manuals heading did not expose a full OEM attachment. The YES TA Series brochure is product literature."
  },
  "02-11": {
    "model": "SUSS ACS200 Gen3 · 200 mm dry handling",
    "photos": [
      {
        "title": "Süss ACS 200 Gen3 installation at EPFL CMi",
        "publisher": "EPFL Center of MicroNanoTechnology",
        "url": "https://www.epfl.ch/research/facilities/cmi/equipment/photolithography/acs200/",
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/equipment/photolithography/acs200/",
        "scope": "Exact generation. This is EPFL's installation, not proof of the simulated dry 200 mm carrier or the different Gen3 TE.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "installation-variant-unverified",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2020/01/ACS_Front_web-e1578572029609.jpg",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "epfl.ch",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "EPFL ACS 200 Gen3 facility overview and operating notes",
        "publisher": "EPFL Center of MicroNanoTechnology",
        "url": "https://www.epfl.ch/research/facilities/cmi/equipment/photolithography/acs200/",
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/equipment/photolithography/acs200/",
        "scope": "Public section II gives local operating notes, not a complete operator handbook or evidence of the Palace dry configuration.",
        "render": "link-only",
        "kind": "facility-sop",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "completePublication": false,
        "publisherRole": "facility",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "epfl.ch",
          "checked": "2026-12-02",
          "delivery": "Public facility HTML; no independently accessible OEM attachment",
          "manufacturerModelIndex": "https://www.suss.com/en/products-solutions/coating-solutions/coating-and-developing/acs200-gen3"
        }
      }
    ],
    "notes": "The SUSS Gen3 product page is corroborating catalog documentation, not a genuine full manual."
  },
  "02-12": {
    "model": "Nikon ECLIPSE LV100ND LED · manual reflected brightfield",
    "photos": [
      {
        "title": "Nikon ECLIPSE LV100ND LED product photograph",
        "publisher": "Nikon Metrology",
        "url": "https://industry.nikon.com/en-us/wp-content/uploads/sites/13/2025/03/LV100ND-LED-2.jpg",
        "sourceUrl": "https://industry.nikon.com/en-us/wp-content/uploads/sites/13/2025/03/LV100ND-LED-2.jpg",
        "scope": "The OEM identifies the exact LV100ND LED, separate from the LV100NDA LED automatic model. Camera, stage and objective choices are not evidence for a particular installed unit.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "imageOrigin": "manufacturer-photograph",
        "originalUrl": "https://industry.nikon.com/en-us/wp-content/uploads/sites/13/2025/03/LV100ND-LED-2.jpg",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "industry.nikon.com",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed",
          "publisherModelIndex": "https://industry.nikon.com/en-us/products/industrial-microscopy/industrial-microscopes/upright-eclipse-lv100nda-lv100nd/"
        }
      }
    ],
    "handbooks": [],
    "notes": "The Nikon LV-N series brochure has individually labeled product photos, not operating instructions. No exact OEM operating manual was verified."
  },
  "03-01": {
    "model": "Temescal BJD 1800",
    "photos": [
      {
        "title": "Temescal BJD 1800 (1) at UC San Diego Nano3",
        "publisher": "UC San Diego Nanofabrication Facility",
        "url": "https://nanofab.ucsd.edu/resources/",
        "sourceUrl": "https://nanofab.ucsd.edu/resources/",
        "scope": "Scroll to Temescal BJD 1800 Ebeam Evaporator (1). Exact model exterior; retrofit controller and hearth options are not asserted for the virtual station.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "installation-variant-unverified",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://nanofab.ucsd.edu/wp-content/uploads/2024/07/QI-Nano3-Cleanroom-Facility-511-of-535-768x1152.jpg",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "nanofab.ucsd.edu",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed",
          "independentExactModel": "https://mnfu.technion.ac.il/e-beam-evaporator-airco-temescal-bjd-1800/"
        }
      }
    ],
    "handbooks": [],
    "notes": "No live original Airco/Temescal operator volume was verified from a manufacturer or institution; UCSD/Technion asset pages are not manuals."
  },
  "03-02": {
    "model": "Edwards 306 Vacuum Coater",
    "photos": [
      {
        "title": "BOC Edwards AUTO 306 at Columbia Nano Initiative",
        "publisher": "Columbia University, Columbia Nano Initiative",
        "url": "https://cni.columbia.edu/equipment-2",
        "sourceUrl": "https://cni.columbia.edu/equipment-2",
        "scope": "The register's short Edwards 306 name denotes the AUTO 306 cabinet chosen for the model. Columbia's equipment has an upgraded interface, not a factory-original controller claim.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://images.squarespace-cdn.com/content/v1/64748c374073c862ac17f47e/c5eb22ad-759f-4a1b-a275-96648c20e7f5/20180522_100031_resized.jpg",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "cni.columbia.edu",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "AUTO 306 Vacuum Coater, Volume 2: Operating Instructions",
        "publisher": "BOC Edwards",
        "url": "https://nfc.arizona.edu/sites/default/files/2022-02/e090-02-860.pdf",
        "sourceUrl": "https://nfc.arizona.edu/sites/default/files/2022-02/e090-02-860.pdf",
        "scope": "The original factory operating volume for AUTO 306. It does not establish Columbia's later interface or any installed options. Installation and maintenance are separately published.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "E090-02-860 · Issue E (custodian listing)",
        "custodian": "University of Arizona NanoFabrication Core Facility",
        "volume": "2",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "nfc.arizona.edu",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified",
          "pages": 52,
          "custodianCatalog": "https://nfc.arizona.edu/electron-beam-manuals",
          "coverMedium": "Scan; title and issue corroborated by the official custodian index"
        }
      },
      {
        "title": "AUTO 306 Vacuum Coater, Volume 1: Installation and Maintenance",
        "publisher": "BOC Edwards",
        "url": "https://nfc.arizona.edu/sites/default/files/2022-02/e090-03-860.pdf",
        "sourceUrl": "https://nfc.arizona.edu/sites/default/files/2022-02/e090-03-860.pdf",
        "scope": "Original turbomolecular-pumping installation and maintenance volume. Its drawings are dimensional references, not the separate factory operating volume.",
        "render": "link-only",
        "kind": "service-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "E090-03-860 · Issue G",
        "custodian": "University of Arizona NanoFabrication Core Facility",
        "volume": "1",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "nfc.arizona.edu",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified"
        }
      }
    ],
    "notes": "Both manufacturer volumes are live PDFs. No claim about the Columbia retrofit or actual Palace operation follows."
  },
  "03-03": {
    "model": "Kurt J. Lesker PVD 75 RF/DC",
    "photos": [
      {
        "title": "WashU's Kurt J. Lesker PVD 75 RF/DC magnetron sputter system",
        "publisher": "Washington University in St. Louis, IMSE",
        "url": "https://imse.washu.edu/facilities/micronanofab/deposition.html",
        "sourceUrl": "https://imse.washu.edu/facilities/micronanofab/deposition.html",
        "scope": "The RF & DC Magnetron Sputter section is the exact reference, distinct from the e-beam PVD 75 listed above it. Target options are not inferred from the cabinet image.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://imse.washu.edu/images/SPUTTER.jpg",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "imse.washu.edu",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Texas A&M Lesker PVD 75 dielectric-sputter SOP",
        "publisher": "Texas A&M AggieFab",
        "url": "https://aggiefab.tamu.edu/wp-content/uploads/2023/06/Operation-Spec-Lesker-PVD-75-RF-Sputter-Rev2.pdf",
        "sourceUrl": "https://aggiefab.tamu.edu/wp-content/uploads/2023/06/Operation-Spec-Lesker-PVD-75-RF-Sputter-Rev2.pdf",
        "scope": "Reference procedure and annotated controls for Texas A&M's RF dielectric PVD 75 only, not the WashU RF/DC setup or OEM operator manual.",
        "render": "link-only",
        "kind": "facility-sop",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "completePublication": false,
        "publisherRole": "facility",
        "edition": "Rev 2 · 5 June 2023",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "aggiefab.tamu.edu",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified",
          "pages": 14
        }
      }
    ],
    "notes": "OEM PVD 75 operation manual Version 8.0 (November 2012) was indexed, but the Umeå archive and EquipX PDF links returned 404. Exclude stale links; no confirmed complete live OEM manual."
  },
  "03-04": {
    "model": "Denton Discovery 635",
    "photos": [
      {
        "title": "Denton Discovery 635, Utah Nanofab equipment photograph",
        "publisher": "University of Utah Nanofab",
        "url": "https://www.nanofab.utah.edu/wiki/denton-635-2/",
        "sourceUrl": "https://www.nanofab.utah.edu/wiki/denton-635-2/",
        "scope": "The selected Utah installation lists serial 69469. UCSD's Discovery 635 is a different installation; the 635/785 brochure is not proof of installed options.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://www.nanofab.utah.edu/wp-content/uploads/2025/11/Denton-635-Tool.png",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "nanofab.utah.edu",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Utah Nanofab Denton 635 sputter SOP",
        "publisher": "University of Utah Nanofab",
        "url": "https://www.nanofab.utah.edu/wp-content/uploads/2022/11/Denton-635-SOP-pdf.pdf",
        "sourceUrl": "https://www.nanofab.utah.edu/wp-content/uploads/2022/11/Denton-635-SOP-pdf.pdf",
        "scope": "Nine-page facility SOP linked on the selected equipment record. Not a manufacturer handbook or a procedure executed by the read-only Palace witness.",
        "render": "link-only",
        "kind": "facility-sop",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "completePublication": false,
        "publisherRole": "facility",
        "edition": "Revision 0-080816 (printed)",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "nanofab.utah.edu",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified",
          "pages": 9
        }
      }
    ],
    "notes": "The 635/785 OEM PDF is a family product brochure; the 635 utility drawing identifies physical installation rather than operation. No full public factory manual was verified."
  },
  "03-05": {
    "model": "Savannah S100 thermal ALD",
    "photos": [
      {
        "title": "Cambridge NanoTech Savannah S100 at CIC nanoGUNE",
        "publisher": "CIC nanoGUNE",
        "url": "https://www.nanogune.eu/en/nanogune-at-a-glance/facilities-equipment/equipment/ald-cambridge-nanotech-savannah-s100",
        "sourceUrl": "https://www.nanogune.eu/en/nanogune-at-a-glance/facilities-equipment/equipment/ald-cambridge-nanotech-savannah-s100",
        "scope": "The facility identifies and depicts its exact Savannah S100, not the S200. Installed options and precursor count for the virtual station remain distinct.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "installation-variant-unverified",
        "imageOrigin": "facility-photograph",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "nanogune.eu",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed",
          "independentExactModel": "https://www.bnl.gov/cfn/equipment/details.php?q=300151"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Savannah 100 & 200 Atomic Layer Deposition System: User Manual",
        "publisher": "Cambridge NanoTech Inc.",
        "url": "https://tanglab.hku.hk/wp-content/uploads/2023/09/Savannah_ALD_User_Manual_2007.pdf",
        "sourceUrl": "https://tanglab.hku.hk/wp-content/uploads/2023/09/Savannah_ALD_User_Manual_2007.pdf",
        "scope": "Complete original two-model publication; it explicitly includes S100 and distinguishes it from S200. Not an installation-specific service manual.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "2007 English edition",
        "custodian": "University of Hong Kong, Tang Lab",
        "rights": "Link only. The original copyright notice prohibits reproduction or online publication without prior written consent.",
        "sourceAudit": {
          "sourceHost": "tanglab.hku.hk",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified",
          "pages": 37
        }
      }
    ],
    "notes": "S100 coverage is explicit within a two-model book, not evidence that pictured options are installed."
  },
  "03-08": {
    "model": "SCS PDS 2010 Labcoter 2 · dry reference",
    "photos": [
      {
        "title": "SCS Labcoter 2 PDS 2010 manufacturer product photograph",
        "publisher": "Specialty Coating Systems",
        "url": "https://scscoatings.com/wp-content/uploads/2020/03/2010_labcoater2.pdf#page=1",
        "sourceUrl": "https://scscoatings.com/wp-content/uploads/2020/03/2010_labcoater2.pdf#page=1",
        "scope": "The OEM's brochure cover names the pictured PDS 2010. This is a model photograph, not an installation or an operating handbook.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "imageOrigin": "manufacturer-photograph",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "scscoatings.com",
          "checked": "2026-12-02",
          "delivery": "OEM brochure first page, titled product photograph"
        }
      }
    ],
    "handbooks": [
      {
        "title": "PDS 2010 Labcoter 2 Parylene Deposition System: Operator’s Manual",
        "publisher": "Specialty Coating Systems",
        "url": "https://bionium.miami.edu/_assets/pdf/manuals/from-vendors-3/scs-coter.pdf#page=1",
        "sourceUrl": "https://bionium.miami.edu/_assets/pdf/manuals/from-vendors-3/scs-coter.pdf#page=1",
        "scope": "Genuine exact PDS 2010 factory operating volume, distinct from the sales brochure. The cover, contents and terminal pages are the same revision; cover serial is blank. No procedure is connected to the Palace dry station.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "Revision 48",
        "custodian": "University of Miami Bionium",
        "rights": "Link only. Specialty Coating Systems is the named copyright holder; no reproduction permission was established.",
        "sourceAudit": {
          "sourceHost": "bionium.miami.edu",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified"
        }
      }
    ],
    "notes": "Brochure only for the photo. The original operator publication is a separate instrument-specific item."
  },
  "05-04": {
    "model": "J.A. Woollam alpha-SE",
    "photos": [
      {
        "title": "Woollam alpha-SE at Columbia Nano Initiative",
        "publisher": "Columbia University, Columbia Nano Initiative",
        "url": "https://cni.columbia.edu/woollam-alphase-ellipsometer",
        "sourceUrl": "https://cni.columbia.edu/woollam-alphase-ellipsometer",
        "scope": "The referenced historical alpha-SE, not the successor alpha 2.0 now advertised at the old OEM product slug. Installed options are not inferred.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "installation-variant-unverified",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://images.squarespace-cdn.com/content/v1/64748c374073c862ac17f47e/b7518b83-9032-4e3f-824f-7a35ae9d76f1/Alpha-SE.png",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "cni.columbia.edu",
          "checked": "2026-12-02",
          "delivery": "Exact facility or manufacturer image confirmed",
          "independentExactModel": "https://www.nuance.northwestern.edu/archive-pages/nufab-instruments/characterization/ellipsometer.html"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Texas A&M Woollam alpha-SE facility SOP",
        "publisher": "Texas A&M AggieFab",
        "url": "https://aggiefab.tamu.edu/wp-content/uploads/2023/04/SOP_Wollam-Ellipsometer.pdf",
        "sourceUrl": "https://aggiefab.tamu.edu/wp-content/uploads/2023/04/SOP_Wollam-Ellipsometer.pdf",
        "scope": "Four-page alpha-SE facility procedure, not the manufacturer Hardware Manual or an alpha 2.0 guide.",
        "render": "link-only",
        "kind": "facility-sop",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "completePublication": false,
        "publisherRole": "facility",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "aggiefab.tamu.edu",
          "checked": "2026-12-02",
          "delivery": "Public PDF and original title verified",
          "pages": 4
        }
      }
    ],
    "notes": "The old EquipX OEM Hardware Manual URL returned 404. No live authoritative complete factory book was verified."
  },
  "05-05": {
    "model": "Filmetrics F40 visible-band analyzer / Olympus BX51M",
    "photos": [
      {
        "title": "Caltech Olympus BX51M with Filmetrics F40 installed",
        "publisher": "Caltech Kavli Nanoscience Institute",
        "url": "https://lab.kni.caltech.edu/Light_Microscope_with_Spectroscopic_Reflectometer",
        "sourceUrl": "https://lab.kni.caltech.edu/Light_Microscope_with_Spectroscopic_Reflectometer",
        "scope": "The Caltech photograph depicts the matching two-component installation, not an F40 alone or a BX53M.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://lab.kni.caltech.edu/images/labkni/f/f5/Olympus-BX51M-with-Filmetrics-F40.jpg",
        "rights": "External source link only. No permission to copy, embed, rehost, or redistribute has been established in this review.",
        "sourceAudit": {
          "sourceHost": "lab.kni.caltech.edu",
          "checked": "2026-12-02",
          "delivery": "Institutional equipment page identifies both models; exact image HTTP 200 image/jpeg via HEAD"
        }
      }
    ],
    "handbooks": [],
    "notes": "Caltech lists two OEM manuals and an SOP, but the three Box links returned 404. An authentic Olympus component publication exists on a seller site, but a current manufacturer or institutional English base-manual delivery was not verified and it would not document F40."
  },
  "05-06": {
    "model": "CDE ResMap 178 · manual load, Jandel 1 mm inline cartridge",
    "photos": [
      {
        "title": "Creative Design Engineering ResMap 178",
        "publisher": "Creative Design Engineering (CDE)",
        "url": "https://cde-resmap.com/up-to-8-resmap-178/",
        "sourceUrl": "https://cde-resmap.com/up-to-8-resmap-178/",
        "scope": "The manufacturer's specific 178 enclosure. The photo does not identify the probe cartridge, spacing, or selected head.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "imageOrigin": "manufacturer-photograph",
        "originalUrl": "https://cde-resmap.com/wp-content/uploads/2016/03/up-to-8-remap178.jpg",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "cde-resmap.com",
          "delivery": "Published exact model and image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "ResMap Four Point Probe User Manual",
        "publisher": "Creative Design Engineering (CDE)",
        "url": "https://cores.arizona.edu/sites/default/files/attachments-service/cde_operation_manual.pdf",
        "sourceUrl": "https://cores.arizona.edu/sites/default/files/attachments-service/cde_operation_manual.pdf",
        "scope": "CDE's original family book includes a specific 178 column and distinguishes its manual loading from other ResMap models. It is not the Jandel cartridge publication or proof of 1 mm spacing.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "custodian": "University of Arizona Core Facilities",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "cores.arizona.edu",
          "delivery": "Original document content and delivery verified",
          "pdfPages": 41
        }
      }
    ],
    "notes": "The book includes 178 explicitly but does not establish the selected Jandel cartridge."
  },
  "05-10": {
    "model": "HORIBA LabRAM HR Evolution, Olympus BX-series / 532 nm virtual branch",
    "photos": [
      {
        "title": "LabRAM HR Evolution at the New Mexico Bureau of Geology",
        "publisher": "New Mexico Bureau of Geology & Mineral Resources, New Mexico Tech",
        "url": "https://geoinfo.nmt.edu/labs/raman/equipment/home.html",
        "sourceUrl": "https://geoinfo.nmt.edu/labs/raman/equipment/home.html",
        "scope": "Exact HR Evolution instrument. The facility documents a 532 nm path and a separate 266 nm laser; installed optics and stand suffix are not asserted for the virtual model.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "installation-variant-unverified",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://geoinfo.nmt.edu/labs/raman/images/Instrument1-500.jpg",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "geoinfo.nmt.edu",
          "delivery": "Published exact model and image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "LabRAM HR Evolution User Manual",
        "publisher": "HORIBA Jobin Yvon",
        "url": "https://www.dartmouth.edu/emlab/docs/horiba_scientific_labram_hr_evolution_raman_spectrometer_manual.pdf",
        "sourceUrl": "https://www.dartmouth.edu/emlab/docs/horiba_scientific_labram_hr_evolution_raman_spectrometer_manual.pdf",
        "scope": "Genuine exact HR Evolution operating book. It is not proof of the camera, stand generation or selected optical branch in the pictured installation.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "2013 English publication",
        "custodian": "Dartmouth Electron Microscope Facility",
        "rights": "Link only. Publisher copyright or explicit restrictions on reproduction remain in force.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "dartmouth.edu",
          "delivery": "Original document content and delivery verified",
          "pdfPages": 69
        }
      }
    ],
    "notes": "The manual prohibits unauthorized reproduction. Exact installed optical options are separate."
  },
  "09-03": {
    "model": "Keithley 2450 SourceMeter",
    "photos": [
      {
        "title": "Keithley 2450 SourceMeter SMU product photograph",
        "publisher": "Keithley Instruments / Tektronix",
        "url": "https://download.tek.com/datasheet/2450-Datasheet_1KW-60904-01.pdf#page=1",
        "sourceUrl": "https://download.tek.com/datasheet/2450-Datasheet_1KW-60904-01.pdf#page=1",
        "scope": "Named 2450 product photograph on the manufacturer's data sheet, not a 2450-EC or generic 2400-series photograph.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "imageOrigin": "manufacturer-photograph",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "download.tek.com",
          "delivery": "Exact product photograph on original data-sheet cover"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Model 2450 SourceMeter Instrument User’s Manual",
        "publisher": "Keithley Instruments / Tektronix",
        "url": "https://download.tek.com/manual/2450-900-01E_Aug_2019_User.pdf",
        "sourceUrl": "https://download.tek.com/manual/2450-900-01E_Aug_2019_User.pdf",
        "scope": "Original 2450 user manual, distinct from the quick start, command reference or other 2400-series units.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "2450-900-01 Rev. E · August 2019 (printed)",
        "rights": "Link only. Publisher copyright or explicit restrictions on reproduction remain in force.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "download.tek.com",
          "delivery": "Official record and direct HTTP 200 application/pdf; cover and printed edition verified",
          "manufacturerIndex": "https://www.tek.com/en/keithley-source-measure-units/keithley-smu-2400-graphical-series-sourcemeter-manual-17"
        }
      }
    ],
    "notes": "The Lua software license cited in the book does not license the Keithley publication."
  },
  "10-02": {
    "model": "Axon Digidata 1550B",
    "photos": [
      {
        "title": "Axon Digidata 1550B front product photograph",
        "publisher": "Molecular Devices",
        "url": "https://www.moleculardevices.com/products/axon-patch-clamp-system/digitizers/axon-digidata-1550b-plus-humsilencer",
        "sourceUrl": "https://www.moleculardevices.com/products/axon-patch-clamp-system/digitizers/axon-digidata-1550b-plus-humsilencer",
        "scope": "Exact 1550B enclosure, not 1550A; the photo does not establish a particular HumSilencer option.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "imageOrigin": "manufacturer-photograph",
        "originalUrl": "https://www.moleculardevices.com/products/axon-patch-clamp-system/digitizers/media_1af67d268906d641ca8028631193786d5db848fdf.png?format=png&optimize=medium&width=750",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "moleculardevices.com",
          "delivery": "Published exact model and image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Digidata 1550B Low-Noise Data Acquisition System plus HumSilencer: User Guide",
        "publisher": "Molecular Devices",
        "url": "https://www.moleculardevices.com/sites/default/files/en/assets/user-guide/dd/cns/digidata-1550b-user-guide-5040237c.pdf",
        "sourceUrl": "https://www.moleculardevices.com/sites/default/files/en/assets/user-guide/dd/cns/digidata-1550b-user-guide-5040237c.pdf",
        "scope": "Complete genuine 1550B guide. Variant options are distinguished. It does not establish a configured software release or physical system connection.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "5040237 C · April 2024",
        "rights": "Link only. Publisher copyright or explicit restrictions on reproduction remain in force.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "moleculardevices.com",
          "delivery": "Original document content and delivery verified",
          "pdfPages": 39
        }
      }
    ],
    "notes": "Cover confirms C revision, not the earlier B publication from third-party indexes."
  },
  "10-03": {
    "model": "Axon Axopatch 200B",
    "photos": [
      {
        "title": "Axon Axopatch 200B institutional equipment photographs",
        "publisher": "University of Michigan Property Disposition",
        "url": "https://dispo.umich.edu/lab-scientific/axon-instruments-axopatch-200b-current-voltage-patch-clamp.html",
        "sourceUrl": "https://dispo.umich.edu/lab-scientific/axon-instruments-axopatch-200b-current-voltage-patch-clamp.html",
        "scope": "The model field and gallery identify AXOPATCH 200B. Michigan notes its photos may represent another unit; not a serial, headstage or installed system claim.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "imageOrigin": "facility-photograph",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "dispo.umich.edu",
          "delivery": "Published exact model and image confirmed",
          "manufacturerCrosscheck": "https://www.moleculardevices.com/products/axon-patch-clamp-system/amplifiers/axon-instruments-patch-clamp-amplifiers"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Axopatch 200B Patch Clamp: Theory and Operation",
        "publisher": "Axon Instruments",
        "url": "https://moldevkb.blob.core.windows.net/kb01/documents/cns/axopatch-200b-userguide-2500-121e.pdf",
        "sourceUrl": "https://moldevkb.blob.core.windows.net/kb01/documents/cns/axopatch-200b-userguide-2500-121e.pdf",
        "scope": "Original exact 200B book, preserved by Molecular Devices; not the 200A or MultiClamp 700B.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "2500-121 Rev. E · March 1999",
        "custodian": "Molecular Devices Knowledge Base",
        "rights": "Link only. Publisher copyright or explicit restrictions on reproduction remain in force.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "moldevkb.blob.core.windows.net",
          "delivery": "Original document content and delivery verified",
          "pdfPages": 146
        }
      }
    ],
    "notes": "The OEM feature brochure includes a separate headstage picture, not the amplifier photograph used here."
  },
  "10-06": {
    "model": "Sutter P-1000",
    "photos": [
      {
        "title": "Sutter P-1000 Micropipette Puller",
        "publisher": "Sutter Instrument",
        "url": "https://www.sutter.com/micropipette/p-1000",
        "sourceUrl": "https://www.sutter.com/micropipette/p-1000",
        "scope": "Exact P-1000 case, not the P-97 or P-2000. No consumable, fitted option or calibration is inferred.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "imageOrigin": "manufacturer-photograph",
        "originalUrl": "https://www.sutter.com/hubfs/WEB%20-%20Product%20Images/p-1000.png",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "sutter.com",
          "delivery": "Published exact model and image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "P-1000 Flaming/Brown Micropipette Puller: Operation Manual",
        "publisher": "Sutter Instrument",
        "url": "https://www.sutter.com/hubfs/WEB%20-%20Manuals/P-1000_OpMan.pdf",
        "sourceUrl": "https://www.sutter.com/hubfs/WEB%20-%20Manuals/P-1000_OpMan.pdf",
        "scope": "Exact original operator volume directly linked by the manufacturer, distinct from the separate GUI-only manual and cookbook.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "2020 copyright edition",
        "rights": "Link only. Publisher copyright or explicit restrictions on reproduction remain in force.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "sutter.com",
          "delivery": "Original document content and delivery verified",
          "pdfPages": 104
        }
      }
    ],
    "notes": "The OEM explicitly reserves rights; public delivery is not permission to copy into the experience."
  },
  "10-09": {
    "model": "Intan RHS 128ch M4200 + M4016/M4032 headstages",
    "photos": [
      {
        "title": "Intan RHS M4200 controller and RHS headstage family",
        "publisher": "Intan Technologies",
        "url": "https://www.intantech.com/stim_record_controller.html",
        "sourceUrl": "https://www.intantech.com/stim_record_controller.html",
        "scope": "Exact M4200 controller enclosure. The pictured configuration does not establish the selection or simultaneous use of specific headstage variants.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "controller-exact-accessories-unverified",
        "imageOrigin": "manufacturer-photograph",
        "originalUrl": "https://www.intantech.com/image-src/front_angle_RHS_4SPI_with_headstages_940.jpg",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "intantech.com",
          "delivery": "Published exact model and image confirmed",
          "headstageModelIndex": "https://intantech.com/RHS_headstages.html"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Intan Stimulation/Recording Controller User Guide",
        "publisher": "Intan Technologies",
        "url": "https://www.intantech.com/files/Intan_Stim_Recording_Controller_user_guide.pdf",
        "sourceUrl": "https://www.intantech.com/files/Intan_Stim_Recording_Controller_user_guide.pdf",
        "scope": "Original hardware guide explicitly identifies the 128-channel RHS M4200 and related headstages. Different from the RHD recorder or the RHX software guide.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "11 December 2024 (printed update)",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "intantech.com",
          "delivery": "Original document content and delivery verified",
          "pdfPages": 10,
          "officialIndex": "https://intantech.com/downloads.html?tabSelect=Manuals"
        }
      }
    ],
    "notes": "Open source code and design-file licenses are separate from this guide and manufacturer photographs; no public guide reuse grant was verified."
  },
  "12-05": {
    "model": "Yokogawa CSU-W1 on Nikon TiE (configuration reference)",
    "photos": [
      {
        "title": "Yokogawa CSU-W1 on Nikon TiE at OHSU",
        "publisher": "Oregon Health & Science University Advanced Light Microscopy Core",
        "url": "https://www.ohsu.edu/advanced-light-microscopy-core/yokogawa-csu-w1-spinning-disk-confocal-nikon-tie",
        "sourceUrl": "https://www.ohsu.edu/advanced-light-microscopy-core/yokogawa-csu-w1-spinning-disk-confocal-nikon-tie",
        "scope": "OHSU names and photographs the matching CSU-W1 + Nikon TiE pair. Camera and objectives differ between installations.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://www.ohsu.edu/sites/default/files/2020-06/Nikon%20SDC.jpg",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "ohsu.edu",
          "delivery": "Published exact model and image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Institut Jacques Monod: Spinning Disk Nikon CSU-W1 facility user manual",
        "publisher": "Institut Jacques Monod, ImagoSeine",
        "url": "https://www.ijm.fr/wp-content/uploads/2024/09/MP_MANUAL_CSU-W1_NIKON.pdf",
        "sourceUrl": "https://www.ijm.fr/wp-content/uploads/2024/09/MP_MANUAL_CSU-W1_NIKON.pdf",
        "scope": "Exact CSU-W1 scanner component, but the manual identifies the stand as Nikon Ti2, not TiE. This is an institutional manual for a different integration, not an OEM workcell publication.",
        "render": "link-only",
        "kind": "facility-operator-handbook",
        "modelCoverage": "component-only",
        "configurationCoverage": "different-microscope-stand",
        "completePublication": false,
        "publisherRole": "facility",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "ijm.fr",
          "delivery": "Live HTTP 200 application/pdf; scope and Nikon Ti2 confirmed in source"
        }
      }
    ],
    "notes": "No complete public original operating material was verified for the exact CSU-W1 + TiE configuration. Yokogawa's BU80C01D01-01E is a brochure."
  },
  "12-09": {
    "model": "ZEISS Elyra 7",
    "photos": [
      {
        "title": "ZEISS Elyra 7 Lattice SIM microscope at Columbia",
        "publisher": "Columbia University PBCF Core Facility",
        "url": "https://pbcf.chem.columbia.edu/content/elyra-7-lattice-sim-microscope",
        "sourceUrl": "https://pbcf.chem.columbia.edu/content/elyra-7-lattice-sim-microscope",
        "scope": "Named model photograph of the Elyra 7; software versions and illumination or camera add-ons do not transfer between installations.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "installation-variant-unverified",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://pbcf.chem.columbia.edu/sites/pbcf.chem.columbia.edu/files/styles/cu_crop/public/content/Instruments/Instrument_Images/Zeiss_Elyra_7_SIM_Microscope.jpg.webp?itok=JddKcCue",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "pbcf.chem.columbia.edu",
          "delivery": "Published exact model and image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "ZEISS ELYRA 7 Operating Manual",
        "publisher": "Carl Zeiss Microscopy",
        "url": "https://health.uconn.edu/cell-analysis-modeling/wp-content/uploads/sites/149/2024/04/ELYRA-7-Operating-Manual_2019_V02.pdf",
        "sourceUrl": "https://health.uconn.edu/cell-analysis-modeling/wp-content/uploads/sites/149/2024/04/ELYRA-7-Operating-Manual_2019_V02.pdf",
        "scope": "Original exact Elyra 7 operating publication; its cover specifies ZEN 3.0 SR black edition. Not proof of the installed add-ons or current software.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "March 2019 · ZEN 3.0 SR black edition; V02 archive filename",
        "custodian": "UConn Health Center for Cell Analysis & Modeling",
        "rights": "Link only. Publisher copyright or explicit restrictions on reproduction remain in force.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "health.uconn.edu",
          "delivery": "Live HTTP 200 application/pdf; indexed cover, contents and late operation chapters verified",
          "independentEquipmentRecord": "https://scopem.ethz.ch/center/instruments-alphabetical/Zeiss_Elyra7.html"
        }
      }
    ],
    "notes": "ETH's SIM processing guide is a separate workflow reference, not the manufacturer operator volume."
  },
  "14-01": {
    "model": "Instron 5944",
    "photos": [
      {
        "title": "Instron 5944 at Kansas State University",
        "publisher": "Kansas State University Materials Characterization",
        "url": "https://www.k-state.edu/materials-characterization/equipment/instron-5944-test-frame.html",
        "sourceUrl": "https://www.k-state.edu/materials-characterization/equipment/instron-5944-test-frame.html",
        "scope": "Exact 5944 load frame; the photographed grips and load cell are particular to this installation, not a claim about the dry simulation.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "installation-variant-unverified",
        "imageOrigin": "facility-photograph",
        "originalUrl": "https://www.k-state.edu/materials-characterization/images/equipment/Instron%205944.jpg",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "k-state.edu",
          "delivery": "Published exact model and image confirmed",
          "otherExactInstitution": "https://www.clemson.edu/centers-institutes/scbiocraft/bet/instruments.html"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Instron 5940 Series Single Column Table Frames: System Support",
        "publisher": "Instron / Illinois Tool Works",
        "url": "https://www.instron.com/wp-content/uploads/2024/07/5940-single-column-table-frames-system-support.pdf",
        "sourceUrl": "https://www.instron.com/wp-content/uploads/2024/07/5940-single-column-table-frames-system-support.pdf",
        "scope": "Factory installation/system-support volume with a separate 5944 row. Actual cover says Revision E, even though the PDF title field says Revision D. It is not the Bluehill software or operation book.",
        "render": "link-only",
        "kind": "service-manual",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "M10-16246-EN Revision E (printed cover)",
        "rights": "Link only. Publisher copyright or explicit restrictions on reproduction remain in force.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "instron.com",
          "delivery": "Original document content and delivery verified",
          "pdfPages": 68,
          "metadataConflict": "PDF title Revision D; primary cover Revision E"
        }
      }
    ],
    "notes": "Exact 5944 frame scope established; no verified complete Bluehill experiment manual."
  },
  "14-05": {
    "model": "Optics11 Piuma",
    "photos": [
      {
        "title": "Optics11 Life photograph of the Piuma indenter setup",
        "publisher": "Optics11 Life",
        "url": "https://www.optics11life.com/wp-content/uploads/Piuma_user_manual.pdf#page=13",
        "sourceUrl": "https://www.optics11life.com/wp-content/uploads/Piuma_user_manual.pdf#page=13",
        "scope": "OEM Figure 3 shows the Piuma indenter head, OP1550 interferometer and controller. It does not stamp the photographed hardware as V3; the separate exact V3 specification identifies the generation.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "family-model",
        "configurationCoverage": "hardware-revision-unverified",
        "imageOrigin": "manufacturer-photograph",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "optics11life.com",
          "delivery": "Direct original manual PDF, printed page 7 Figure 3",
          "exactHardwareSpecification": "https://www.optics11life.com/wp-content/uploads/Optics11_PiumaV3_specifications_2020.pdf"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Piuma benchtop nanoindentation platform user manual",
        "publisher": "Optics11 Life",
        "url": "https://www.optics11life.com/wp-content/uploads/Piuma_user_manual.pdf",
        "sourceUrl": "https://www.optics11life.com/wp-content/uploads/Piuma_user_manual.pdf",
        "scope": "Original complete Piuma manual for software 3.5.0. The software version is not proof of hardware V3 or a particular probe and stage.",
        "render": "link-only",
        "kind": "operator-manual",
        "modelCoverage": "includes-model",
        "configurationCoverage": "hardware-revision-unverified",
        "completePublication": true,
        "publisherRole": "manufacturer",
        "edition": "Software 3.5.0 (printed cover)",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "optics11life.com",
          "delivery": "Original document content and delivery verified",
          "pdfPages": 89
        }
      }
    ],
    "notes": "Manufacturer V3 specifications accompany this family photograph. No independently confirmed exact hardware-V3 photograph or hardware-specific book is claimed."
  },
  "14-09": {
    "model": "FLIR E95 / 24° lens (78502-0301)",
    "photos": [
      {
        "title": "FLIR E95 manufacturer's camera photograph",
        "publisher": "Teledyne FLIR",
        "url": "https://www.flir.com/products/e95/",
        "sourceUrl": "https://www.flir.com/products/e95/",
        "scope": "Exact discontinued E95 body. The photo does not independently identify the lens. The manufacturer supplement lists 24° part 78502-0301.",
        "render": "link-only",
        "rights": "External link only; no explicit permission to copy, embed, or redistribute for this use was verified.",
        "modelCoverage": "exact-model",
        "configurationCoverage": "lens-unverified",
        "imageOrigin": "manufacturer-photograph",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "flir.com",
          "delivery": "Published exact model and image confirmed"
        }
      }
    ],
    "handbooks": [
      {
        "title": "FLIR: Changing and Calibrating Lenses",
        "publisher": "FLIR Systems",
        "url": "https://flir.netx.net/file/asset/13299/original/attachment",
        "sourceUrl": "https://flir.netx.net/file/asset/13299/original/attachment",
        "scope": "This genuine manufacturer accessory publication explicitly includes E95 24° SKU 78502-0301. The E95 product page files it under User Manual but it is not the complete camera operator manual.",
        "render": "link-only",
        "kind": "module-user-guide",
        "modelCoverage": "includes-model",
        "configurationCoverage": "exact-sku-listed",
        "completePublication": false,
        "publisherRole": "manufacturer",
        "edition": "T810264 AC / 45029 · 18 September 2017",
        "rights": "Link only. Publisher copyright or explicit restrictions on reproduction remain in force.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "flir.netx.net",
          "delivery": "Original document content and delivery verified",
          "pdfPages": 10,
          "manufacturerDownloadIndex": "https://www.flir.com/products/e95/?docPage=4&page=4"
        }
      }
    ],
    "notes": "T810216 is a 2018 product catalog; current FLIR 5v82 documentation is for the 2020 release. No full 2017 E95 operator book verified from an OEM or institution."
  },
  "03-12": {
    "model": "Harrick Basic PDC-32G-2 · documentary static exterior",
    "photos": [
      {
        "title": "Harrick PDC-32G-2, manufacturer-manual photograph",
        "publisher": "Harrick Plasma",
        "url": "https://harrickplasma.com/wp-content/uploads/2025/06/PDC-32G-2-UserManual-2025-v3.pdf#page=1",
        "scope": "Cover shows the precise 230 V PDC-32G-2 lower cleaner beneath an optional gauge assembly; the gauge is not evidence that it is installed in the virtual configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "partial-configuration",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "harrickplasma.com",
          "sourceLabel": "Harrick PDC-32G-2, manufacturer-manual photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; model confirmed on cover"
        },
        "sourceUrl": "https://harrickplasma.com/wp-content/uploads/2025/06/PDC-32G-2-UserManual-2025-v3.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "PDC-32G-2 (230 V) Basic Plasma Cleaner User Manual",
        "publisher": "Harrick Plasma",
        "url": "https://harrickplasma.com/wp-content/uploads/2025/06/PDC-32G-2-UserManual-2025-v3.pdf",
        "scope": "Original full manufacturer handbook for the selected 230 V suffix. The 115 V PDC-32G is a different electrical variant.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "harrickplasma.com",
          "sourceLabel": "PDC-32G-2 (230 V) Basic Plasma Cleaner User Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; cover and manufacturer text verified"
        },
        "sourceUrl": "https://harrickplasma.com/wp-content/uploads/2025/06/PDC-32G-2-UserManual-2025-v3.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true
      }
    ],
    "notes": "Manufacturer visual and operator reference only; the revised station remains a sealed documentary exterior."
  },
  "04-02": {
    "model": "Oxford PlasmaLab 100 ICP",
    "photos": [
      {
        "title": "University of Minnesota Oxford Plasmalab System100 ICP180 bay photograph",
        "publisher": "University of Minnesota Nano Fabrication Center",
        "url": "https://apps.mnc.umn.edu/pub/equipment/oxford_sop.pdf#page=1",
        "scope": "Photograph and name on page 1 identify an ICP180 in the facility. Does not show every option in the revised virtual three-frame configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "apps.mnc.umn.edu",
          "sourceLabel": "University of Minnesota Oxford Plasmalab System100 ICP180 bay photograph",
          "checked": "2026-12-02",
          "delivery": "institutional PDF opened, caption and model verified"
        },
        "sourceUrl": "https://apps.mnc.umn.edu/pub/equipment/oxford_sop.pdf",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "University of Minnesota Plasmalab System100 ICP180 SOP",
        "publisher": "University of Minnesota Nano Fabrication Center",
        "url": "https://apps.mnc.umn.edu/pub/equipment/oxford_sop.pdf",
        "scope": "A public site-specific operating procedure for its bay installation, not the complete manufacturer operator handbook.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "apps.mnc.umn.edu",
          "sourceLabel": "University of Minnesota Plasmalab System100 ICP180 SOP",
          "checked": "2026-12-02",
          "delivery": "institutional PDF opened; model, cover and printed revision verified"
        },
        "sourceUrl": "https://apps.mnc.umn.edu/pub/equipment/oxford_sop.pdf",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false,
        "edition": "Revision 5, 27 March 2020"
      },
      {
        "title": "Oxford Plasmalab System 100 ICP180 installation and parts references",
        "publisher": "Oxford Instruments Plasma Technology",
        "url": "https://www.nanofab.utah.edu/wp-content/uploads/2022/10/Oxford-100-Manual.pdf#page=204",
        "scope": "University of Utah-hosted manufacturer binder sections contain ICP180 layout drawings and parts documentation, including a three-frame drawing. These are not a verified complete operator handbook.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "nanofab.utah.edu",
          "sourceLabel": "Oxford Plasmalab System 100 ICP180 installation and parts references",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; exact manufacturer installation section and model verified"
        },
        "sourceUrl": "https://www.nanofab.utah.edu/wp-content/uploads/2022/10/Oxford-100-Manual.pdf#page=204",
        "kind": "service-manual",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "Installation section Issue 5, June 2005",
        "custodian": "University of Utah Nanofab"
      }
    ],
    "notes": "Link exact ICP180 references; no public complete exact OEM operator handbook verified. NIST’s uncredited generic ICP tool photo is not substituted."
  },
  "04-12": {
    "model": "EVG 501 wafer bonder",
    "photos": [
      {
        "title": "AggieFab EVG 501 installed bonder photograph",
        "publisher": "Texas A&M AggieFab",
        "url": "https://aggiefab.tamu.edu/wp-content/uploads/2020/04/evg-501-wafer-bonder.jpg",
        "scope": "Facility image of its documented EVG 501 machine, not the EVG 510 or proof of a production accessory configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "aggiefab.tamu.edu",
          "sourceLabel": "AggieFab EVG 501 installed bonder photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 JPEG and institution equipment record verified"
        },
        "sourceUrl": "https://aggiefab.tamu.edu/equipment/evg-501-wafer-bonder/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "AggieFab EVG 501 Wafer Bonder Operating Specification",
        "publisher": "Texas A&M AggieFab",
        "url": "https://aggiefab.tamu.edu/wp-content/uploads/2022/03/Operation-Spec-EVG-501-Wafer-Bonder_Rev-B.pdf",
        "scope": "Facility operation specification for this tool. It names the separate EVG user manual as a local reference, which is not this publication.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "aggiefab.tamu.edu",
          "sourceLabel": "AggieFab EVG 501 Wafer Bonder Operating Specification",
          "checked": "2026-12-02",
          "delivery": "institutional PDF opened; 12 pages",
          "pages": 12
        },
        "sourceUrl": "https://aggiefab.tamu.edu/equipment/evg-501-wafer-bonder/",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false,
        "edition": "Revision B"
      }
    ],
    "notes": "Original full manufacturer operator handbook not established in public delivery; current revised station is documentary."
  },
  "05-03": {
    "model": "Bruker Dimension Icon",
    "photos": [
      {
        "title": "Caltech Bruker Dimension Icon AFM installation photographs",
        "publisher": "Caltech Molecular Materials Research Center",
        "url": "https://mmrc.caltech.edu/AFM%20Dimension%20Icon/Dimension%20Icon.html",
        "scope": "Facility photo set of the Dimension Icon, not a FastScan or Icon-PI image. This installed machine has facility options which do not establish the virtual AVH-1000 and controller accessory list.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "mmrc.caltech.edu",
          "sourceLabel": "Caltech Bruker Dimension Icon AFM installation photographs",
          "checked": "2026-12-02",
          "delivery": "institutional named photo page opened"
        },
        "sourceUrl": "https://mmrc.caltech.edu/AFM%20Dimension%20Icon/Dimension%20Icon.html",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Dimension Icon with ScanAsyst: Instruction Manual",
        "publisher": "Bruker Nano Surfaces",
        "url": "https://www.fullertonlab.pitt.edu/sites/default/files/Bruker_Dimension.pdf",
        "scope": "Genuine Bruker manual with NanoScope V and selected Dimension Icon stand coverage. This edition also distinguishes additional Icon variants and does not establish all installed accessories.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The publisher explicitly requires written permission to reproduce the publication.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "fullertonlab.pitt.edu",
          "sourceLabel": "Dimension Icon with ScanAsyst: Instruction Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; cover, rev table, contents and exact chapters verified"
        },
        "sourceUrl": "https://www.fullertonlab.pitt.edu/sites/default/files/Bruker_Dimension.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "004-1023-000, Revision E, 11 February 2010",
        "custodian": "University of Pittsburgh Fullerton Laboratory"
      },
      {
        "title": "Torsional Force Microscopy: a Standard Operating Procedure (SOP) - author text selections",
        "publisher": "Pendharkar et al. / arXiv",
        "url": "https://arxiv.org/html/2308.08814v2#Sx5",
        "scope": "Selected author-written TFM research-procedure text for the Bruker Dimension Icon with NanoScope V at Stanford. Not the Bruker OEM instruction manual, not a room operation mode, and not evidence that the synthetic RIDGE-20 exercise runs TFM.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Authors’ Creative Commons Attribution 4.0 International grant for arXiv v2; selected author-written prose only.",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "arxiv.org",
          "method": "author manuscript v2 original publication and grant",
          "evidence": "Exact original #Sx5 author-authored SOP identifies Bruker Dimension Icon at Stanford. Version-specific arXiv license verified CC BY 4.0. Only attributed selected text is staged separately.",
          "rightsEvidence": [
            "https://arxiv.org/abs/2308.08814v2",
            "https://creativecommons.org/licenses/by/4.0/"
          ],
          "sourceHtmlSha256": "2364e3ae5b8299761b4101e1ff5e8bfa41e57cc9e9de19a5b09b0c45cddeb43e",
          "selectedEditionManifestSha256": "ee2ae3d5046bebcca1348a4c460f4957140805c47e663f13af7668f6b12e69ba"
        },
        "sourceUrl": "https://arxiv.org/abs/2308.08814v2",
        "kind": "research-methods-guide-excerpt",
        "publisherRole": "authors-primary",
        "completePublication": false,
        "edition": "arXiv:2308.08814v2 · 21 December 2023 · selected SOP text"
      }
    ],
    "notes": "The same registered stand is pictured. The exact optional enclosure and other accessories are not certified by that photo."
  },
  "08-12": {
    "model": "JBC DDSE-1QF electric layout / DDE-D / T245 + DR560",
    "photos": [
      {
        "title": "JBC DDSE-QF rework station and hardware assortment",
        "publisher": "JBC Tools",
        "url": "https://www.jbctools.com/ddse-ddve-2-tools-dde-station-product-1745.html",
        "scope": "Official station-family photo and SKU selector include DDSE-1QF. The image does not independently distinguish 1QF voltage markings from related QF suffixes.",
        "render": "link-only",
        "modelCoverage": "family-model",
        "configurationCoverage": "controller-exact-accessories-unverified",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "jbctools.com",
          "sourceLabel": "JBC DDSE-QF rework station and hardware assortment",
          "checked": "2026-12-02",
          "delivery": "manufacturer equipment page and regional variant selector verified"
        },
        "sourceUrl": "https://www.jbctools.com/ddse-ddve-2-tools-dde-station-product-1745.html",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "DDSE-QF Rework Soldering Station Plug & Play",
        "publisher": "JBC Tools",
        "url": "https://www.jbctools.com/pdf/plug-play-ddse-qf-rework-soldering-station-jbc-0036924_ID-261627_EN.pdf",
        "scope": "Four-page manufacturer setup pictorial for the QF kit family. This quick start is not the complete DDSE-1QF handbook.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "jbctools.com",
          "sourceLabel": "DDSE-QF Rework Soldering Station Plug & Play",
          "checked": "2026-12-02",
          "delivery": "manufacturer PDF opened; four pages",
          "pages": 4
        },
        "sourceUrl": "https://www.jbctools.com/ddse-ddve-2-tools-dde-station-product-1745.html",
        "kind": "getting-started-guide",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "0036924"
      },
      {
        "title": "DDE 2-Tool Control Unit Instruction Manual",
        "publisher": "JBC Tools",
        "url": "https://www.jbctools.com/pdf/manual-dde-d-control-unit-0035481_ID-255079_EN.pdf",
        "scope": "Genuine manual for the DDE-D control unit within the kit. Does not replace the full station and accessories handbook.",
        "render": "link-only",
        "modelCoverage": "component-only",
        "configurationCoverage": "partial-configuration",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "jbctools.com",
          "sourceLabel": "DDE 2-Tool Control Unit Instruction Manual",
          "checked": "2026-12-02",
          "delivery": "manufacturer PDF opened; 16 pages and DDE-D control family verified",
          "pages": 16
        },
        "sourceUrl": "https://www.jbctools.com/ddse-ddve-2-tools-dde-station-product-1745.html",
        "kind": "module-user-guide",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "0035481"
      }
    ],
    "notes": "The manufacturer’s generic DDSE manual link delivered DDSE-QC, not the specified QF variant; a full kit handbook was not verified."
  },
  "09-04": {
    "model": "Tektronix MSO64B / 6-BW-1000 with CH1 TPP1000",
    "photos": [
      {
        "title": "Tektronix 6 Series B MSO vendor product-gallery photograph",
        "publisher": "Tektronix",
        "url": "https://www.tek.com/en/products/oscilloscopes/6-series-b-mso.html",
        "scope": "The MSO64B is listed in the family, but marketing photography may show a different channel-count model. Neither the MSO64B body photo nor selected TPP1000 wiring is confirmed by this image.",
        "render": "link-only",
        "modelCoverage": "family-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "tek.com",
          "sourceLabel": "Tektronix 6 Series B MSO vendor product-gallery photograph",
          "checked": "2026-12-02",
          "delivery": "manufacturer gallery and four-channel model table verified"
        },
        "sourceUrl": "https://www.tek.com/en/products/oscilloscopes/6-series-b-mso.html",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "4, 5, 6 Series MSO Help: Tektronix Primary User publication",
        "publisher": "Tektronix",
        "url": "https://www.tek.com/en/manual/oscilloscope/4-5-6-series-mso-help-5-series-mso-low-profile",
        "scope": "The original Primary User publication is the printable on-instrument operating help. The official scope explicitly lists MSO64B on firmware 2.14 and newer. It is not a separate TPP1000 probe handbook.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Tektronix permits owner internal/personal copies of supported manuals, not public redistribution without written authorization.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "tek.com",
          "sourceLabel": "4, 5, 6 Series MSO Help: Tektronix Primary User publication",
          "checked": "2026-12-02",
          "delivery": "publisher record opened; official manual download responded HTTP 200 application/octet-stream; full PDF not inspected",
          "originalUrl": "https://download.tek.com/manual/4-5-6-SeriesMSO_Help_077189905.pdf"
        },
        "sourceUrl": "https://www.tek.com/en/manual/oscilloscope/4-5-6-series-mso-help-5-series-mso-low-profile",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "077-1899-05, 15 September 2026"
      }
    ],
    "notes": "Model included in authentic current official help; do not count the vendor family gallery as a verified exact MSO64B/TPP1000 photo."
  },
  "09-06": {
    "model": "Keysight 33622A Trueform (dual channel, standard bench configuration)",
    "photos": [
      {
        "title": "Keysight 33622A standard (no GPIB) front product photograph",
        "publisher": "Keysight Technologies",
        "url": "https://www.keysight.com/us/en/product/33622A/waveform-generator-120-mhz-2-channel.html",
        "scope": "Manufacturer identifies its pictured standard 33622A option. The front photo does not independently confirm installed hidden options.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "keysight.com",
          "sourceLabel": "Keysight 33622A standard (no GPIB) front product photograph",
          "checked": "2026-12-02",
          "delivery": "manufacturer product image and variant label verified"
        },
        "sourceUrl": "https://www.keysight.com/us/en/product/33622A/waveform-generator-120-mhz-2-channel.html",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Keysight Trueform Series Waveform Generator Operating and Service Guide",
        "publisher": "Keysight Technologies",
        "url": "https://docs.rs-online.com/31ad/A700000009347839.pdf",
        "scope": "This manufacturer-authored publication includes the exact 33622A model in its options table. The linked public delivery is RS’s original Keysight PDF; Keysight’s separate current vendor publication landing is a form, not a direct PDF.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The publisher explicitly requires written permission to reproduce the publication.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "docs.rs-online.com",
          "sourceLabel": "Keysight Trueform Series Waveform Generator Operating and Service Guide",
          "checked": "2026-12-02",
          "delivery": "publisher PDF cover, copyright page and 33622A model table inspected; full end-to-end pagination unverified"
        },
        "sourceUrl": "https://www.keysight.com/zz/en/support/33622A/waveform-generator-120-mhz-2-channel.html",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "33500-90901, Edition 4, June 2021",
        "custodian": "RS Components"
      }
    ],
    "notes": "An original publication covering the exact 33622A, not a model-exclusive book; raw OEM landing download is gated and no personal data was entered."
  },
  "09-07": {
    "model": "Keysight E4980A 2 MHz + 16034E SMD fixture",
    "photos": [
      {
        "title": "Keysight E4980A precision LCR meter front photograph",
        "publisher": "Keysight Technologies",
        "url": "https://www.keysight.com/content/dam/keysight/en/img/migrated/scene7/products/wn/PROD-715495-01.png",
        "scope": "Manufacturer image for the E4980A 2 MHz chassis. It is not a photo of the entire assembled 16034E fixture and meter.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "keysight.com",
          "sourceLabel": "Keysight E4980A precision LCR meter front photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PNG; product record and E4980A identifier verified"
        },
        "sourceUrl": "https://www.keysight.com/us/en/product/E4980A/precision-lcr-meter-20-hz-2-mhz.html",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Keysight E4980A/AL Precision LCR Meter User’s Guide",
        "publisher": "Keysight Technologies",
        "url": "https://www.cmc.ca/wp-content/uploads/2019/07/E4980A-User-Guide.pdf",
        "scope": "Original manufacturer user guide covers the selected E4980A and its distinct E4980AL variant. This file’s internal title and part number supersede an outdated E4980-90200 index label.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The publisher explicitly requires written permission to reproduce the publication.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "cmc.ca",
          "sourceLabel": "Keysight E4980A/AL Precision LCR Meter User’s Guide",
          "checked": "2026-12-02",
          "delivery": "PDF opened, internal publication and copyright inspected, 529 pages",
          "pages": 529
        },
        "sourceUrl": "https://www.keysight.com/us/en/product/E4980A/precision-lcr-meter-20-hz-2-mhz.html",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "E4980-90230, Edition 16, October 2019",
        "custodian": "CMC Microsystems"
      }
    ],
    "notes": "The three-dimensional meter and selected accessory identifiers are not inferred from the chassis photo; no whole configuration photo is claimed."
  },
  "09-10": {
    "model": "Stanford Research Systems SR560",
    "photos": [
      {
        "title": "Stanford Research Systems SR560 front three-quarter photograph",
        "publisher": "Stanford Research Systems",
        "url": "https://www.thinksrs.com/images/instr/sr560/SR560%20Wide.jpg",
        "scope": "Original exact-model SR560 chassis display from the manufacturer’s product gallery.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "thinksrs.com",
          "sourceLabel": "Stanford Research Systems SR560 front three-quarter photograph",
          "checked": "2026-12-02",
          "delivery": "manufacturer image and model page verified"
        },
        "sourceUrl": "https://www.thinksrs.com/products/sr560.html",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Model SR560 Low-Noise Preamplifier Operating Manual",
        "publisher": "Stanford Research Systems",
        "url": "https://www.thinksrs.com/downloads/pdfs/manuals/SR560m.pdf",
        "scope": "Full original SR560 operating and service reference with exact model printed on the cover.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "thinksrs.com",
          "sourceLabel": "Model SR560 Low-Noise Preamplifier Operating Manual",
          "checked": "2026-12-02",
          "delivery": "manufacturer PDF cover and contents viewed; 56 pages",
          "pages": 56
        },
        "sourceUrl": "https://www.thinksrs.com/products/sr560.html",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Revision 3.1, April 2023"
      }
    ],
    "notes": "Original equipment references only. The revised station remains a passive virtual response experiment."
  },
  "12-02": {
    "model": "Nikon Eclipse Ti2",
    "photos": [
      {
        "title": "Nikon ECLIPSE Ti2-E motorized microscope press photograph",
        "publisher": "Nikon Corporation",
        "url": "https://www.nikon.com/content/dam/web-assets/nikoncom/company/local/global/en/news/2016/img/pic_161109_01.jpg",
        "scope": "Exact selected Ti2-E stand. Nikon specifies that this photo includes a layer/extension box, unlike the single-layer virtual reconstruction.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "partial-configuration",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "nikon.com",
          "sourceLabel": "Nikon ECLIPSE Ti2-E motorized microscope press photograph",
          "checked": "2026-12-02",
          "delivery": "original photo displayed and official exact model/extension-box caption verified"
        },
        "sourceUrl": "https://www.nikon.com/company/news/2016/1109_ti2_01/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Nikon ECLIPSE Ti2 Series: Ti2 Control instruction manual for iOS",
        "publisher": "Nikon Corporation",
        "url": "https://www.manual-dl.microscope.healthcare.nikon.com/en/Ti2-Control/pdf/M707_E11_Ti2Control_iOS.pdf",
        "scope": "Genuine application manual with explicit Ti2-E chapters. This is not the separate Ti2-E hardware-stand operator handbook.",
        "render": "link-only",
        "modelCoverage": "component-only",
        "configurationCoverage": "partial-configuration",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "manual-dl.microscope.healthcare.nikon.com",
          "sourceLabel": "Nikon ECLIPSE Ti2 Series: Ti2 Control instruction manual for iOS",
          "checked": "2026-12-02",
          "delivery": "manufacturer PDF pages and specific Ti2-E chapter verified",
          "documentFileId": "M707_E11"
        },
        "sourceUrl": "https://www.manual-dl.microscope.healthcare.nikon.com/en/Ti2-Control/pdf/M707_E11_Ti2Control_iOS.pdf",
        "kind": "module-user-guide",
        "publisherRole": "manufacturer",
        "completePublication": false
      },
      {
        "title": "Multiple Colour Combinations Well-plate Imaging — Nikon Ti2-E NIS-Elements JOBs",
        "publisher": "protocols.io (Springer Nature)",
        "credit": "Joe Airey (Nikon Healthcare UK)",
        "url": "https://doi.org/10.17504/protocols.io.rm7vz684xgx1/v1",
        "sourceUrl": "https://www.protocols.io/view/multiple-colour-combinations-well-plate-imaging-d7dw9i7e.pdf",
        "edition": "Version 1 · 3 April 2025",
        "kind": "acquisition-software-guide",
        "scope": "One authored Nikon Ti2-E NIS-Elements JOBs well-plate imaging method. Not the whole software manual, a hardware handbook, or actual VR control.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "distinct-software-workflow",
        "completePublication": false,
        "publisherRole": "research-publication",
        "rights": "The authored protocol text is CC BY 4.0. This does not license the NIS-Elements software, the linked JOB binary or any hardware handbook. The licensed text edition omits screenshots and the binary.",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
        "sourceAudit": {
          "checked": "2026-12-02",
          "licenseEvidence": "https://api.crossref.org/works/10.17504/protocols.io.rm7vz684xgx1/v1",
          "doi": "https://doi.org/10.17504/protocols.io.rm7vz684xgx1/v1",
          "exactSourcePublisherPdfPages": 6,
          "privateEditionManifestSha256": "1a6c121ee0f707bd916128dfff8a5951076171d4351c9f0c770529b26c6ee0b8",
          "status": "source verified; separate private text reader candidate; no native control or site publication",
          "sourceHost": "doi.org",
          "method": "original DOI-versioned author publication and publisher-deposited Crossref license",
          "evidence": "Publisher PDF pp. 1–2 identify Joe Airey, Nikon Healthcare UK, the Ti2-E and NIS-Elements JOBs. Exact Crossref v1 shows CC BY 4.0 effective 3 April 2025.",
          "delivery": "Canonical publisher v1 record and six-page original PDF fetched. The DOI is registered; resolver delivery was not independently completed from this environment."
        }
      }
    ],
    "notes": "Exact motorized stand identified. Separate authentic Nikon hardware handbook delivery was not verified; app guidance is scoped separately."
  },
  "12-03": {
    "model": "ZEISS LSM 980 with Airyscan 2 · side-port documentary configuration",
    "photos": [
      {
        "title": "NIEHS ZEISS LSM 980 Airyscan facility photograph",
        "publisher": "National Institute of Environmental Health Sciences",
        "url": "https://www.niehs.nih.gov/sites/default/files/research/atniehs/facilities/fmic/equipment/zeiss_lsm_980_img.jpg",
        "scope": "Original facility photograph of an inverted LSM 980 with Airyscan. The educational side-port arrangement and every detector option are not confirmed by this photo.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. Credited in the facility source to NIEHS Multimedia Services; the photographer is documented as an agency contractor, so no federal public-domain or republication claim is made.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "niehs.nih.gov",
          "sourceLabel": "NIEHS ZEISS LSM 980 Airyscan facility photograph",
          "checked": "2026-12-02",
          "delivery": "original image and named asset displayed",
          "rightsEvidence": [
            "https://www.niehs.nih.gov/health/kids/about/web-policies",
            "https://tools.niehs.nih.gov/careerfair/_assets/Symposium%20Booklet_2021_508.pdf#page=38"
          ]
        },
        "sourceUrl": "https://www.niehs.nih.gov/research/atniehs/facilities/fmic/equipment",
        "imageOrigin": "facility-photograph",
        "credit": "Steven R. McCaw, NIEHS Multimedia Services"
      },
      {
        "title": "NTU Singapore ZEISS LSM 980 facility photograph",
        "publisher": "Nanyang Technological University",
        "url": "https://www.ntu.edu.sg/images/librariesprovider12/specialized-facilities/microscopy-library/zeiss-lsm980.jpg",
        "scope": "Exact stand model from the revised page’s installed-image source. This photograph does not establish every imaging option.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "ntu.edu.sg",
          "sourceLabel": "NTU Singapore ZEISS LSM 980 facility photograph",
          "checked": "2026-12-02",
          "delivery": "original institutional photograph displayed; exact model provenance checked"
        },
        "sourceUrl": "https://www.ntu.edu.sg/images/librariesprovider12/specialized-facilities/microscopy-library/zeiss-lsm980.jpg",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "ZEISS LSM 980 instruction manual",
        "publisher": "Carl Zeiss Microscopy GmbH",
        "url": "https://www.zeiss.com.sg/content/dam/rms/countries/singapore/apac/lsm980-manual.pdf",
        "scope": "Full original ZEISS instruction manual for LSM 980 with Airyscan 2 coverage, not a combined manual of every local hardware option.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The publisher explicitly requires written permission to reproduce the publication.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "zeiss.com.sg",
          "sourceLabel": "ZEISS LSM 980 instruction manual",
          "checked": "2026-12-02",
          "delivery": "manufacturer PDF, 94 pages; title, rev, applicable model and copyright verified",
          "pages": 94
        },
        "sourceUrl": "https://www.zeiss.com.sg/content/dam/rms/countries/singapore/apac/lsm980-manual.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Revision 5, effective December 2022"
      },
      {
        "title": "Zeiss 980 User Guide - NIEHS facility text selections",
        "publisher": "NIEHS / NIH",
        "credit": "Courtesy: NIEHS Fluorescence Microscopy and Imaging Center",
        "url": "https://www.niehs.nih.gov/sites/default/files/research/atniehs/facilities/fmic/equipment/user_guide_for_zeiss_lsm_980_inverted_confocal_microscope_with_airyscan_508.pdf",
        "sourceUrl": "https://www.niehs.nih.gov/research/atniehs/facilities/fmic/equipment",
        "edition": "NIEHS facility text selections · July 2023 source PDF",
        "kind": "facility-handbook-excerpt",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "completePublication": false,
        "publisherRole": "institution-primary",
        "scope": "Selected NIEHS hardware and acquisition guidance for its alternate inverted instrument configuration. It is not the ZEISS manufacturer manual, and the simulated side-port station does not reproduce the facility's ZEN/optical/installation details.",
        "rights": "NIEHS-authored U.S. government prose only; public-domain text per NIEHS policy and 17 USC 105. No claim for images or the whole PDF.",
        "render": "link-only",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "niehs.nih.gov",
          "method": "exact official equipment-page PDF and government-authored text grant",
          "evidence": "Publisher lists inverted LSM 980 with Airyscan2; original PDF and XMP author are NIEHS. Original PDF independently retrieved exactly. Neither the OEM handbook nor alternate accessories are reclassified.",
          "rightsEvidence": [
            "https://www.niehs.nih.gov/health/kids/about/web-policies",
            "https://uscode.house.gov/us/usc/t17/s105/",
            "https://www.nih.gov/about-nih/frequently-asked-questions"
          ],
          "originalReadingManifestSha256": "ed8c24be85de9e494cedd2263ffe5d264a296dfb7bc1081db651ca4c6b217b55",
          "delivery": "Official 31-page institute PDF served as valid original bytes. Reader presents selected public-domain prose only, not the illustrated PDF."
        }
      }
    ],
    "notes": "NIH/NIEHS photography attribution is explicit, but it does not license local re-use. The stand remains a documentary configuration, not a functioning microscope."
  },
  "12-07": {
    "model": "ZEISS Lightsheet 7",
    "photos": [
      {
        "title": "UAB ZEISS Lightsheet 7 installation photograph",
        "publisher": "University of Alabama at Birmingham",
        "url": "https://www.uab.edu/cores/ircp/images/Zeiss_Lightsheet_7.jpg",
        "scope": "Original facility photo matches the registered Lightsheet 7 model. Not a Lattice Lightsheet 7 or a Lightsheet Z.1; accessories remain institution-specific.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this source was established.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "uab.edu",
          "sourceLabel": "UAB ZEISS Lightsheet 7 installation photograph",
          "checked": "2026-12-02",
          "delivery": "original JPEG and institution model record displayed"
        },
        "sourceUrl": "https://www.uab.edu/cores/ircp/hrif-equipment/fluorescence-microscopes/zeiss-lightsheet-7",
        "imageOrigin": "facility-photograph"
      },
      {
        "title": "NIEHS ZEISS Lightsheet 7 facility photograph",
        "publisher": "National Institute of Environmental Health Sciences",
        "url": "https://www.niehs.nih.gov/sites/default/files/research/atniehs/assets/images/zeiss_lightsheet_7.png",
        "scope": "Exact Lightsheet 7 photographs and attribution are in the facility index, with the facility’s particular hardware options. Not a Lattice Lightsheet 7 or proof of the simulated accessories.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. Credited in the facility source to NIEHS Multimedia Services; the photographer is documented as an agency contractor, so no federal public-domain or republication claim is made.",
        "sourceAudit": {
          "method": "identified-primary-publication-or-custodian-evidence",
          "sourceHost": "niehs.nih.gov",
          "sourceLabel": "NIEHS ZEISS Lightsheet 7 facility photograph",
          "checked": "2026-12-02",
          "delivery": "original image and named asset displayed",
          "rightsEvidence": [
            "https://www.niehs.nih.gov/health/kids/about/web-policies",
            "https://tools.niehs.nih.gov/careerfair/_assets/Symposium%20Booklet_2021_508.pdf#page=38"
          ]
        },
        "sourceUrl": "https://www.niehs.nih.gov/research/atniehs/facilities/fmic/equipment",
        "imageOrigin": "facility-photograph",
        "credit": "Steven R. McCaw, NIEHS Multimedia Services"
      }
    ],
    "handbooks": [],
    "notes": "No full publicly deliverable manufacturer operator handbook established. ZEISS installation document was indexed but the official file delivery returned 404 at review; keep this gap rather than substituting the Lattice Lightsheet 7 handbook."
  },
  "08-09": {
    "model": "Balzers HLT 160 (guide BG 800 387 BE/B)",
    "photos": [
      {
        "title": "Original Balzers HLT 160 operating-manual cover photograph",
        "publisher": "Balzers",
        "url": "https://www.artisantg.com/info/pfeiffer_vacuum_balzers_hlt_160_manual_2021322125736.pdf#page=2",
        "scope": "Exact HLT 160 pictured on the original manufacturer cover. The commercial archive wraps this copy and the photo alone does not identify an individual serial or internal configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "artisantg.com",
          "sourceLabel": "Original Balzers HLT 160 operating-manual cover photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; first original cover and exact product image inspected"
        },
        "sourceUrl": "https://www.artisantg.com/info/pfeiffer_vacuum_balzers_hlt_160_manual_2021322125736.pdf#page=2",
        "imageOrigin": "manufacturer-photograph",
        "custodian": "Artisan Technology Group"
      }
    ],
    "handbooks": [
      {
        "title": "Balzers HLT 160 Operating Instructions",
        "publisher": "Balzers",
        "url": "https://www.artisantg.com/info/pfeiffer_vacuum_balzers_hlt_160_manual_2021322125736.pdf",
        "scope": "Authentic exact-model operator scan bracketed by the independent equipment supplier’s cover and footer. Completeness of the original printing and any separate sheets is not asserted.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "artisantg.com",
          "sourceLabel": "Balzers HLT 160 Operating Instructions",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 45-page PDF; first manufacturer cover and numbered text verified",
          "pages": 45,
          "distributorAffiliation": false
        },
        "sourceUrl": "https://www.artisantg.com/info/pfeiffer_vacuum_balzers_hlt_160_manual_2021322125736.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "BG 800 387 BE/B (9401)",
        "custodian": "Artisan Technology Group, independent supplier"
      },
      {
        "title": "Balzers HLT 160 Short Operating Instructions addendum",
        "publisher": "Balzers",
        "url": "https://nfc.arizona.edu/sites/default/files/2022-02/balzers-_short_operating_instructions.tif__0.pdf",
        "scope": "Original short manufacturer addendum, hosted by the University of Arizona’s facility. It references the principal HLT 160 book; it does not replace it.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "nfc.arizona.edu",
          "sourceLabel": "Balzers HLT 160 Short Operating Instructions addendum",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; original cover code and cross-reference checked; four pages",
          "pages": 4
        },
        "sourceUrl": "https://nfc.arizona.edu/balzers-helium-leak-detector",
        "kind": "getting-started-guide",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "BG 800 430 BE/A (9609)",
        "custodian": "University of Arizona NanoFabrication Core Facility"
      }
    ],
    "notes": "Original Balzers materials describe the exact model; the virtual station does not operate a real vacuum system."
  },
  "09-11": {
    "model": "Stanford Research Systems SR860",
    "photos": [
      {
        "title": "Stanford Research Systems SR860 three-quarter exterior photograph",
        "publisher": "Stanford Research Systems",
        "url": "https://www.thinksrs.com/images/instr/sr860/SR860_Lt_Wide.jpg",
        "scope": "Manufacturer gallery photograph of the exact SR860 500 kHz chassis, not an SR865A or SR830.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "thinksrs.com",
          "sourceLabel": "Stanford Research Systems SR860 three-quarter exterior photograph",
          "checked": "2026-12-02",
          "delivery": "OEM product record and original exact image displayed"
        },
        "sourceUrl": "https://www.thinksrs.com/products/sr860.html",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "SR860 500 kHz DSP Lock-In Amplifier manual",
        "publisher": "Stanford Research Systems",
        "url": "https://www.thinksrs.com/downloads/pdfs/manuals/SR860m.pdf",
        "scope": "The exact SR860 manufacturer product page and manual index both point to this live PDF. The current PDF’s internal edition was not independently read, so no mirrored revision or complete-pagination claim is made.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "thinksrs.com",
          "sourceLabel": "SR860 500 kHz DSP Lock-In Amplifier manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 application/pdf; 7,427,859 bytes by HEAD; OEM index verified",
          "manufacturerIndex": "https://thinksrs.com/downloads/man.html"
        },
        "sourceUrl": "https://www.thinksrs.com/products/sr860.html",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Exact model and manufacturer operator download established. A version number from a third-party edition is not assigned to the current file."
  },
  "10-07": {
    "model": "Sutter MP-285",
    "photos": [
      {
        "title": "Sutter MP-285 joystick system manufacturer cover photograph",
        "publisher": "Sutter Instrument Company",
        "url": "https://www.sutter.com/hubfs/WEB%20-%20Manuals/MP-285_OpMan_Joystick_BasicOp.pdf?hsLang=en#page=1",
        "scope": "The original Joystick Basic Operations cover shows the MP-285 equipment assembly for the correct joystick variant, not the distinct ROE control interface.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "sutter.com",
          "sourceLabel": "Sutter MP-285 joystick system manufacturer cover photograph",
          "checked": "2026-12-02",
          "delivery": "OEM PDF cover photograph and exact joystick publication checked"
        },
        "sourceUrl": "https://www.sutter.com/micromanipulation/mp-285",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "MP-285 System: Joystick Basic Operations",
        "publisher": "Sutter Instrument Company",
        "url": "https://www.sutter.com/hubfs/WEB%20-%20Manuals/MP-285_OpMan_Joystick_BasicOp.pdf?hsLang=en",
        "scope": "Manufacturer’s exact joystick guide, the first part of its two-document operator set. It is not the separate rotary optical encoder (ROE) guide.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "sutter.com",
          "sourceLabel": "MP-285 System: Joystick Basic Operations",
          "checked": "2026-12-02",
          "delivery": "OEM original 38-page PDF, cover and scope verified",
          "pages": 38
        },
        "sourceUrl": "https://www.sutter.com/product-support",
        "kind": "getting-started-guide",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Revision 3.07, 22 January 2021"
      },
      {
        "title": "MP-285 System Reference Manual",
        "publisher": "Sutter Instrument Company",
        "url": "https://www.sutter.com/hubfs/WEB%20-%20Manuals/MP-285A_RefMan.pdf?hsLang=en",
        "scope": "Manufacturer’s in-depth reference, complementary to Joystick Basic Operations. The support listing includes MP-285[A]; this reference is not exclusive to the selected control variant.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "sutter.com",
          "sourceLabel": "MP-285 System Reference Manual",
          "checked": "2026-12-02",
          "delivery": "OEM original 126-page PDF, printed title, edition and copyright verified",
          "pages": 126
        },
        "sourceUrl": "https://www.sutter.com/product-support",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Revision 4.09, 22 January 2021"
      }
    ],
    "notes": "Both parts of the published operator reference are linked; joystick-specific and shared references are plainly separated."
  },
  "11-05": {
    "model": "Thorlabs PM100D (sensor selected separately)",
    "photos": [
      {
        "title": "Thorlabs PM100D manufacturer cover photograph",
        "publisher": "Thorlabs",
        "url": "https://media.thorlabs.com/globalassets/items/p/pm/pm1/pm100d/17654-d02.pdf#page=1",
        "scope": "The pictured unit is the exact PM100D handheld console. No separate detector head, material, or connection choice is implied.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "media.thorlabs.com",
          "sourceLabel": "Thorlabs PM100D manufacturer cover photograph",
          "checked": "2026-12-02",
          "delivery": "200 PDF, exact manufacturer cover photo and model title verified"
        },
        "sourceUrl": "https://www.thorlabs.com/catalogpages/Obsolete/2025/PM100D.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "PM100D Optical Power and Energy Meter: Operation Manual",
        "publisher": "Thorlabs",
        "url": "https://media.thorlabs.com/globalassets/items/p/pm/pm1/pm100d/17654-d02.pdf",
        "scope": "Full original PM100D console operation book. Detachable sensors have independent specifications and are not thereby selected for the virtual station.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "media.thorlabs.com",
          "sourceLabel": "PM100D Optical Power and Energy Meter: Operation Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; manufacturer cover, printed revision and exact operating section verified"
        },
        "sourceUrl": "https://media.thorlabs.com/globalassets/items/p/pm/pm1/pm100d/17654-d02.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "17654-D02 Revision J, 25 October 2023"
      }
    ],
    "notes": "Console only. Do not treat model-specific sensor behavior as covered by the photographed console."
  },
  "11-09": {
    "model": "Coherent Monaco 1035-80-60 (research example)",
    "photos": [
      {
        "title": "Coherent Monaco 1035 family product photograph",
        "publisher": "Coherent",
        "url": "https://assets.coherent.com/is/image/coherentinc/monaco-1035?%24small%24=",
        "scope": "Coherent identifies the image as Monaco 1035 family; the photograph itself does not establish the 80-60 label, serial, controller or remote options.",
        "render": "link-only",
        "modelCoverage": "family-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "assets.coherent.com",
          "sourceLabel": "Coherent Monaco 1035 family product photograph",
          "checked": "2026-12-02",
          "delivery": "manufacturer original image asset HTTP 200 JPEG",
          "modelDataUrl": "https://www.coherent.com/resources/file/view/key/monaco-1035-ds"
        },
        "sourceUrl": "https://www.coherent.com/lasers/ultrashort-pulse/monaco",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [],
    "notes": "The original Coherent Monaco manual historically listed 1035-80-60, but official operator PDF delivery returned 404. No substitute technical sheet or sibling laser is presented as a working handbook. Virtual exterior is sealed."
  },
  "13-09": {
    "model": "Leica EM AFS2",
    "photos": [
      {
        "title": "Leica EM AFS2 exact manufacturer product photograph",
        "publisher": "Leica Microsystems",
        "url": "https://www.leica-microsystems.com/fileadmin/_processed_/a/3/csm_Leica_EM_AFS2_Freeze-substitution-embedding_list_54099be29e.jpg",
        "scope": "Exact EM AFS2 cabinet, without a claim that all separately mounted accessories are in the photo or virtual build.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "leica-microsystems.com",
          "sourceLabel": "Leica EM AFS2 exact manufacturer product photograph",
          "checked": "2026-12-02",
          "delivery": "live OEM original image and exact product record displayed"
        },
        "sourceUrl": "https://www.leica-microsystems.com/products/sample-preparation-for-electron-microscopy/p/leica-em-afs2",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Harvard Medical School facility AFS2 SOP",
        "publisher": "Harvard Medical School Electron Microscopy Facility",
        "url": "https://electron-microscopy.hms.harvard.edu/sites/g/files/omnuum4896/files/electron-microscopy/files/standard_operating_procedure_for_afs2.pdf",
        "scope": "Institution-authored AFS2 procedure for its installed instrument. It is not the Leica combined EM AFS2 / EM FSP operating publication.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "electron-microscopy.hms.harvard.edu",
          "sourceLabel": "Harvard Medical School facility AFS2 SOP",
          "checked": "2026-12-02",
          "delivery": "institutional PDF retrieved by web reader; exact title verified"
        },
        "sourceUrl": "https://electron-microscopy.hms.harvard.edu/sites/g/files/omnuum4896/files/electron-microscopy/files/standard_operating_procedure_for_afs2.pdf",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "Leica original 16200032, GAE 01/06, was authenticated from indexed front matter but the Oslo hospital link could not independently deliver live. Kept out of the link catalog rather than implying the facility SOP is that handbook."
  },
  "13-10": {
    "model": "Leica EM ACE600",
    "photos": [
      {
        "title": "Smithsonian National Museum of Natural History Leica ACE600 installation",
        "publisher": "Smithsonian National Museum of Natural History",
        "url": "https://naturalhistory.si.edu/research/mineral-sciences/research-support-facilities/instruments/coater",
        "scope": "Original photo and instrument page identify the closed EM ACE600 exterior. The laboratory’s stage and deposition accessory selection are not inferred for the virtual cabinet.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No image-specific CC0 mark or creator grant was established for this Smithsonian facility photo.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "naturalhistory.si.edu",
          "sourceLabel": "Smithsonian National Museum of Natural History Leica ACE600 installation",
          "checked": "2026-12-02",
          "delivery": "facility page, closed original photograph and exact installation name displayed"
        },
        "sourceUrl": "https://naturalhistory.si.edu/research/mineral-sciences/research-support-facilities/instruments/coater",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Leica EM ACE600 Operating Manual",
        "publisher": "Leica Microsystems",
        "url": "https://www.biomarker.hu/sites/default/files/termek-fajlok/emace600_om_en_01_19_scr_0.pdf",
        "scope": "Full Leica operator publication for the exact ACE600 on a Leica instrument distributor’s site. Its available tool options are not proof of a virtual installation match.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "biomarker.hu",
          "sourceLabel": "Leica EM ACE600 Operating Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; original cover, edition, contents and final sections checked",
          "custodianEvidence": "https://www.biomarker.hu/partner/leica-microsystems"
        },
        "sourceUrl": "https://www.leica-microsystems.com/products/sample-preparation-for-electron-microscopy/p/leica-em-ace600/downloads/",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "167202032, Version 01/19",
        "custodian": "BioMarker, Leica product distributor"
      }
    ],
    "notes": "The manufacturer brochure and any local Kentucky SOP are distinct from the authentic Leica operator manual."
  },
  "13-11": {
    "model": "Leica EM CPD300",
    "photos": [
      {
        "title": "Leica EM CPD300 manufacturer studio photograph",
        "publisher": "Leica Microsystems",
        "url": "https://www.leica-microsystems.com/fileadmin/global/products/Nano/Leica_EM_CPD300_Automated-critical-point-dryer_list.jpg",
        "scope": "Exact named CPD300 housing from the manufacturer image, not a CPD030 or other dryer.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "leica-microsystems.com",
          "sourceLabel": "Leica EM CPD300 manufacturer studio photograph",
          "checked": "2026-12-02",
          "delivery": "original manufacturer image displayed and exact model checked"
        },
        "sourceUrl": "https://www.leica-microsystems.com/products/sample-preparation-for-electron-microscopy/p/leica-em-cpd300/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Leica EM CPD300 Operating Instructions",
        "publisher": "Leica Microsystems",
        "url": "https://www.biomarker.hu/sites/default/files/termek-fajlok/emcpd300_om_en_12_18.pdf",
        "scope": "Exact original Leica operating publication for the EM CPD300. The linked 2018 edition is explicitly distinct from the 06/12 edition used by the separate exterior drawing citation.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "biomarker.hu",
          "sourceLabel": "Leica EM CPD300 Operating Instructions",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; 5,594,303 bytes by HEAD; printed title and edition verified",
          "custodianEvidence": "https://www.biomarker.hu/partner/leica-microsystems"
        },
        "sourceUrl": "https://www.leica-microsystems.com/products/sample-preparation-for-electron-microscopy/p/leica-em-cpd300/",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "167180032, Version 12/18",
        "custodian": "BioMarker, Leica product distributor"
      }
    ],
    "notes": "The earlier MSU archival URL did not reliably deliver raw PDF during review; live 12/18 original was selected without rewriting the provenance for the older published geometry."
  },
  "13-12": {
    "model": "Pelco easiGlow 91000",
    "photos": [
      {
        "title": "UC Davis PELCO easiGlow single-chamber installation photograph",
        "publisher": "University of California, Davis",
        "url": "https://bioem.ucdavis.edu/pelco-easiglow-glow-discharge-system",
        "scope": "Installed single-chamber easiGlow cabinet. Ted Pella lists the individual 91000 separately from dual-chamber 91002 and accessory bundles.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "bioem.ucdavis.edu",
          "sourceLabel": "UC Davis PELCO easiGlow single-chamber installation photograph",
          "checked": "2026-12-02",
          "delivery": "facility instrument page and exact single-chamber model verified",
          "manufacturerModelIndex": "https://www.tedpella.com/easiGlow_html/Glow-Discharge-Cleaning-System.aspx"
        },
        "sourceUrl": "https://bioem.ucdavis.edu/pelco-easiglow-glow-discharge-system",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "PELCO easiGlow 91000 operator manual core",
        "publisher": "Ted Pella",
        "url": "https://docs.research.missouri.edu/emc/Pelco-Easiglow-user-manual.pdf",
        "scope": "Original operator core, with 91000 printed in the list of equipment. The archive begins at printed page 3 and ends at printed page 40, so cover, edition, and uninspected appendices are not certified.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "docs.research.missouri.edu",
          "sourceLabel": "PELCO easiGlow 91000 operator manual core",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; 38-page actual document, original numbered material and SKU checked",
          "pages": 38,
          "firstPrintedPage": 3,
          "lastPrintedPage": 40
        },
        "sourceUrl": "https://research.missouri.edu/electron-microscopy/instrumentation",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "University of Missouri Electron Microscopy Core"
      }
    ],
    "notes": "Exact operating core added, not counted as complete intact original. NIST asset record lacked specific creator credit, so no federal-photo clearance is inferred."
  },
  "16-04": {
    "model": "Millipore Milli-Q IQ 7000 plus one Q-POD",
    "photos": [
      {
        "title": "Millipore Milli-Q IQ 7000 with one Q-POD manufacturer cover photograph",
        "publisher": "Millipore SAS",
        "url": "https://www.sigmaaldrich.com/deepweb/assets/sigmaaldrich/product/documents/368/315/milli-q-iq-7000-um-en-ms.pdf#page=1",
        "scope": "Exact IQ 7000 and one Q-POD assembly are shown on the manufacturer cover. Other modules and output choices are not thereby identified.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "sigmaaldrich.com",
          "sourceLabel": "Millipore Milli-Q IQ 7000 with one Q-POD manufacturer cover photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF and exact two-component cover photograph verified"
        },
        "sourceUrl": "https://www.sigmaaldrich.com/deepweb/assets/sigmaaldrich/product/documents/368/315/milli-q-iq-7000-um-en-ms.pdf#page=1",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Milli-Q IQ 7000 User Manual",
        "publisher": "Millipore SAS",
        "url": "https://www.sigmaaldrich.com/deepweb/assets/sigmaaldrich/product/documents/368/315/milli-q-iq-7000-um-en-ms.pdf",
        "scope": "Full exact manufacturer user manual; applies to the purifier and its Q-POD configurations, including the selected single-dispenser example.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "sigmaaldrich.com",
          "sourceLabel": "Milli-Q IQ 7000 User Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; original copyright and printed document revision verified"
        },
        "sourceUrl": "https://www.sigmaaldrich.com/deepweb/assets/sigmaaldrich/product/documents/368/315/milli-q-iq-7000-um-en-ms.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "V6.0"
      }
    ],
    "notes": "Manufacturer explicitly reserves reproduction inside the original. NIST links a different archived edition; this is the reviewed V6.0 publisher source used by the project."
  },
  "16-06": {
    "model": "Mettler Toledo AE100",
    "photos": [
      {
        "title": "University of Utah Mettler Toledo AE100 laboratory photograph",
        "publisher": "University of Utah Materials Characterization Lab",
        "url": "https://mcl.mse.utah.edu/equipment/analytical-balances/",
        "scope": "Facility’s own original image labeled Mettler Toledo AE100, rather than a generic AE family scale or newer analytical balance.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "mcl.mse.utah.edu",
          "sourceLabel": "University of Utah Mettler Toledo AE100 laboratory photograph",
          "checked": "2026-12-02",
          "delivery": "facility source page and exact named image both displayed"
        },
        "sourceUrl": "https://mcl.mse.utah.edu/equipment/analytical-balances/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Mettler Toledo AE160 / AE100 Operating Instructions",
        "publisher": "Mettler-Toledo GmbH",
        "url": "https://acmerevival.com/wp-content/uploads/2021/03/MettlerAE100AnalyticalBalanceUserManual.pdf",
        "scope": "Full original multilingual operating instructions covering separate exact AE100 and AE160 variants. The manufacturer legacy landing is linked for identification; the physical PDF is in an independent laboratory-equipment service archive.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves rights; no written permission to reproduce or embed was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "acmerevival.com",
          "sourceLabel": "Mettler Toledo AE160 / AE100 Operating Instructions",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 60-page PDF; model cover, scope and printer’s code on last page independently checked",
          "pages": 60
        },
        "sourceUrl": "https://www.mt.com/ca/en/home/phased_out_products/Laboratory_Weighing_Solutions/ae-balances-replacement.html",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "701197, print code 0109/2.33 (© 2001)",
        "custodian": "Acme Revival instrument support archive"
      }
    ],
    "notes": "Model-specific covered by the shared original operating document; the agency-hosted AE50/AE100/AE200 chart is a brief reference, not the full book or a public-domain alternative."
  },
  "16-09": {
    "model": "IKA C-MAG HS 7 (candidate)",
    "photos": [
      {
        "title": "IKA C-MAG HS 7 EU model 3581200 original product photograph",
        "publisher": "IKA",
        "url": "https://www.ika.com/ika/product_art/images/3581200_1.jpg",
        "scope": "Exact named 3581200 OEM image used by the revised passive enclosure; this does not establish the virtual candidate’s physical production sample or external wiring.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "ika.com",
          "sourceLabel": "IKA C-MAG HS 7 EU model 3581200 original product photograph",
          "checked": "2026-12-02",
          "delivery": "manufacturer model identity and original exact product image displayed"
        },
        "sourceUrl": "https://www.ika.com/de/Produkte-LabEq/Magnetruehrer-pg188/C-MAG-HS-7-3581200/Technische-Daten-cptd.html",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "IKA C-MAG HS / HP / MS operating instructions",
        "publisher": "IKA",
        "url": "https://www.ika.com/owa/ika/catalog.get_file?iDoc=0000000000000020000005327&iLang=000&iProduct=&iType=ma",
        "scope": "Manufacturer’s shared operating manual linked from its C-MAG HS 7 downloads page. It includes the selected HS 7 as one variant, not an HS 7-exclusive service guide.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-custodian-evidence",
          "sourceHost": "ika.com",
          "sourceLabel": "IKA C-MAG HS / HP / MS operating instructions",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 download attachment, 967,834 bytes, server explicitly returns the named July 2024 PDF; edition also cross-checked to revised dossier",
          "attachmentType": "application-download",
          "alternateManufacturerIndex": "https://www.ika.com/es/Productos-LabEq/Agitadores-Magneticos-pg188/C-MAG-HS-7-3581200/Descargas-cpdl.html"
        },
        "sourceUrl": "https://www.ika.com/de/Produkte-LabEq/Magnetruehrer-pg188/C-MAG-HS-7-3581200/Downloads-cpdl.html",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "20000005327f, July 2024 file release"
      }
    ],
    "notes": "Photograph anchored to EU 3581200. UK/other product locales may default to other ordering suffixes; no interchangeability claim is made."
  },
  "05-08": {
    "model": "KRÜSS DSA100B Basic / CF04 / manual 500 µL glass syringe",
    "photos": [
      {
        "title": "KRÜSS DSA100B Basic photograph in the official product brochure",
        "publisher": "KRÜSS Scientific",
        "url": "https://images.kruss-scientific.com/files/kruss-bro-dsa100-en.pdf#page=2",
        "scope": "The manufacturer labels the right-hand instrument DSA100B Basic, separate from DSA100S/E family layouts. CF04 and the selected syringe are not both independently readable in this photo.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "partial-configuration",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "images.kruss-scientific.com",
          "sourceLabel": "KRÜSS DSA100B Basic photograph in the official product brochure",
          "checked": "2026-12-02",
          "delivery": "official 2-page brochure opened; exact Basic photograph caption checked"
        },
        "sourceUrl": "https://pceu.kruss-scientific.com/en/products-services/products/dsa100b",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [],
    "notes": "Exact model photograph retained. The old installation-manual URL returns 404 and is not a model-specific operator handbook. A product brochure is not substituted for it."
  },
  "08-10": {
    "model": "Nordson EFD Ultimus V · 7012590",
    "photos": [
      {
        "title": "Nordson Ultimus V 7012590 manufacturer product photograph",
        "publisher": "Nordson EFD",
        "url": "https://www.nordson.com/en/products/efd-products/ultimus-v-dispensers",
        "scope": "Original selected Ultimus V product imagery is paired with SKU 7012590. Any external setup fixtures and consumables are not part of the photo claim.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "nordson.com",
          "sourceLabel": "Nordson Ultimus V 7012590 manufacturer product photograph",
          "checked": "2026-12-02",
          "delivery": "live OEM product gallery and exact 7012590 part table checked"
        },
        "sourceUrl": "https://www.nordson.com/en/products/efd-products/ultimus-v-dispensers",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Nordson EFD Ultimus V Operating Manual",
        "publisher": "Nordson EFD",
        "url": "https://nc-p-001.sitecorecontenthub.cloud/api/public/content/ad6ce7f8a8c34b72bd5295efa895fc74?v=b3982c97",
        "scope": "Full original Ultimus V publication, with the selected 7012590 named in its parts table. It is not the UltimusPlus manual, nor is it the separate mounting or quick-start leaflet.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves reproduction rights; no separate written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "nc-p-001.sitecorecontenthub.cloud",
          "sourceLabel": "Nordson EFD Ultimus V Operating Manual",
          "checked": "2026-12-02",
          "delivery": "official Download link, HTTP 200 PDF; 86 pages, exact type and footer verified",
          "pages": 86
        },
        "sourceUrl": "https://www.nordson.com/en/products/efd-products/ultimus-v-dispensers",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "7014083 v070324 (© 2024)"
      }
    ],
    "notes": "Exact OEM documents for the cabinet interaction model. The dry virtual exhibit is not hardware dispensing."
  },
  "12-04": {
    "model": "Leica STELLARIS 8 tauSTED",
    "photos": [
      {
        "title": "McGill Leica STELLARIS 8 STED-FLIM installed microscope photograph",
        "publisher": "McGill University Advanced BioImaging Facility",
        "url": "https://www.mcgill.ca/abif/files/abif/leica_stellaris_8.jpeg",
        "scope": "McGill confirms the photographed STELLARIS 8 has STED-FLIM. Installed optics, illumination and tauSTED software options are not assumed identical to the separate LSU TauSTED CS Premium installation.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "mcgill.ca",
          "sourceLabel": "McGill Leica STELLARIS 8 STED-FLIM installed microscope photograph",
          "checked": "2026-12-02",
          "delivery": "original image displayed and HTTP 200 JPEG after canonical redirect",
          "referenceVariantRecord": "https://research.lsuhs.edu/cores/research-core-facilities/microscopy/leica-stellaris-8-sted"
        },
        "sourceUrl": "https://www.mcgill.ca/abif/equipment/leica-stellaris-8-sted-flim",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Duke user guide for the Leica Stellaris 8 confocal microscope",
        "publisher": "Duke Light Microscopy Core Facility",
        "url": "https://microscopy.duke.edu/users-guide-leica-stellaris-8-confocal-microscope",
        "scope": "A real facility-authored introductory guide for that installed Stellaris 8 system; it does not authenticate the complete manufacturer TauSTED handbook or the Duke configuration as the same.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "microscopy.duke.edu",
          "sourceLabel": "Duke user guide for the Leica Stellaris 8 confocal microscope",
          "checked": "2026-12-02",
          "delivery": "facility-authored live web guide; scope checked"
        },
        "sourceUrl": "https://microscopy.duke.edu/users-guide-leica-stellaris-8-confocal-microscope",
        "kind": "facility-operator-handbook",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "The LSU exact TauSTED hardware roster corroborates the modeled family independently. The 06/2022 Leica technical features sheet is not an operator handbook."
  },
  "12-06": {
    "model": "ZEISS LSM 980 NLO",
    "photos": [
      {
        "title": "Harvard ZEISS LSM 980 NLO Multi-Photon Microscope photograph",
        "publisher": "Harvard Center for Biological Imaging",
        "url": "https://hcbi.fas.harvard.edu/equipment",
        "scope": "Specifically identified LSM 980 NLO in the Harvard facility, not the different inverted Airyscan 2 photo used by the other station. Different installed optics/laser options are not certified.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "hcbi.fas.harvard.edu",
          "sourceLabel": "Harvard ZEISS LSM 980 NLO Multi-Photon Microscope photograph",
          "checked": "2026-12-02",
          "delivery": "named exact NLO asset rendered on facility equipment page"
        },
        "sourceUrl": "https://hcbi.fas.harvard.edu/zeiss-lsm-980-nlo-multi-photon-microscope",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "ZEISS LSM 980 instruction manual, with NLO / Axio Examiner.Z1 coverage",
        "publisher": "Carl Zeiss Microscopy GmbH",
        "url": "https://www.zeiss.com.sg/content/dam/rms/countries/singapore/apac/lsm980-manual.pdf#page=87",
        "scope": "Official complete LSM 980 platform manual explicitly includes the NLO and its upright Axio Examiner.Z1 configuration in §10.4 Fig. 33. The bookmark highlights that variant, not a separately titled NLO-only book.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves reproduction rights; no separate written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "zeiss.com.sg",
          "sourceLabel": "ZEISS LSM 980 instruction manual, with NLO / Axio Examiner.Z1 coverage",
          "checked": "2026-12-02",
          "delivery": "OEM actual PDF, 94 pages; cover edition, NLO model wording and Fig. 33 verified",
          "pages": 94
        },
        "sourceUrl": "https://www.zeiss.com.sg/content/dam/rms/countries/singapore/apac/lsm980-manual.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "000000-2212-239, Revision 5, effective December 2022"
      }
    ],
    "notes": "Separate NLO-specific matching evidence for this station; the original shared platform book legitimately covers more than one machine layout."
  },
  "12-08": {
    "model": "ZEISS Lattice Lightsheet 7",
    "photos": [
      {
        "title": "Augusta University ZEISS Lattice Lightsheet 7 installed photo",
        "publisher": "Augusta University Cell Imaging Core",
        "url": "https://www.augusta.edu/mcg/cba/cic/instrumentation-zeiss-lattice-light-sheet.pdf#page=1",
        "scope": "Exact Lattice Lightsheet 7 model in an institution-authored equipment record, distinct from the conventional Lightsheet 7 and Lightsheet Z.1.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "augusta.edu",
          "sourceLabel": "Augusta University ZEISS Lattice Lightsheet 7 installed photo",
          "checked": "2026-12-02",
          "delivery": "institutional 3-page actual PDF opened, exact exterior on page 1"
        },
        "sourceUrl": "https://www.augusta.edu/mcg/cba/cic/instrumentation-zeiss-lattice-light-sheet.pdf",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [],
    "notes": "Original operator edition 000000-2324-960, V01 April 2021 identified bibliographically, but no live manufacturer or institutional archive established. Separate ZEISS installation PDF failed live URL delivery; no plain Lightsheet or unauthoritative mirror used."
  },
  "12-10": {
    "model": "Olympus/Evident VS200",
    "photos": [
      {
        "title": "EPFL Olympus SLIDEVIEW VS200 installed front photograph",
        "publisher": "EPFL BioImaging and Optics Platform",
        "url": "https://www.epfl.ch/research/facilities/ptbiop/wp-content/uploads/2023/03/Olympus-Slide-Scanner-3-1024x768.jpeg",
        "scope": "Original EPFL picture of the VS200 scanner. It does not demonstrate that EPFL and this station use the same slide-tray accessory build.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "epfl.ch",
          "sourceLabel": "EPFL Olympus SLIDEVIEW VS200 installed front photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 JPEG; EPFL exterior source and exact OEM instrument match checked"
        },
        "sourceUrl": "https://evidentscientific.com/en/products/slide-scanners/vs200",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Olympus VS200 Instructions for Use, part I of its 2019 regulatory filing",
        "publisher": "Olympus Soft Imaging Solutions GmbH",
        "url": "https://fccid.io/m/ddcd14b3e906defb90333f7b5147e19d47ae56f45887c992f16b2f7466be686a.pdf",
        "scope": "Original Olympus manufacturer file for VS200, published in two parts in the public 2AUAK-VS200 filing. This is part I, not the complete book by itself. Linked public regulatory archive is not an official FCC site.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Olympus authored these files and retained copyright. Public FCC filing/inspection is not a republication license.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "fccid.io",
          "sourceLabel": "Olympus VS200 Instructions for Use, part I of its 2019 regulatory filing",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF, public filing ID and manufacturer-authored cover checked; official FCC endpoint 403 at review",
          "officialExhibit": "https://apps.fcc.gov/eas/GetApplicationAttachment.html?id=4505898"
        },
        "sourceUrl": "https://fccid.io/2AUAK-VS200",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "2019 public filing; Exhibit 4505898",
        "custodian": "FCC ID regulatory archive (independent, not FCC.gov)"
      },
      {
        "title": "Olympus VS200 Instructions for Use, part II of its 2019 regulatory filing",
        "publisher": "Olympus Soft Imaging Solutions GmbH",
        "url": "https://fccid.io/m/c3581c82a52c5294dce58b64972603c47026260db12dc4b0394dbcb3706a477b.pdf",
        "scope": "Original continuation of part I of the Olympus VS200 manufacturer file. Its filing metadata identifies the same applicant, instrument and nonconfidential release. No individual part is claimed as the whole book.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Olympus authored these files and retained copyright. Public FCC filing/inspection is not a republication license.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "fccid.io",
          "sourceLabel": "Olympus VS200 Instructions for Use, part II of its 2019 regulatory filing",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual PDF; public filing author, model, and continuation confirmed; official FCC endpoint 403 at review",
          "officialExhibit": "https://apps.fcc.gov/eas/GetApplicationAttachment.html?id=4505899"
        },
        "sourceUrl": "https://fccid.io/2AUAK-VS200",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "2019 public filing; Exhibit 4505899",
        "custodian": "FCC ID regulatory archive (independent, not FCC.gov)"
      }
    ],
    "notes": "Historical original Olympus documents, not the newer five-file 2025 Evident filing or independent validation of clinical scanning."
  },
  "12-11": {
    "model": "Leica LMD7",
    "photos": [
      {
        "title": "Leica original LMD7 photographs and named accessory layouts",
        "publisher": "Leica Microsystems",
        "url": "https://www.leica-microsystems.com/products/light-microscopes/p/leica-lmd7/media/",
        "scope": "Manufacturer separately labels the LMD7 and flagship LMD7 images versus LMD6. Camera, stage and display options shown in those photographs are not inferred for every virtual station.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "leica-microsystems.com",
          "sourceLabel": "Leica original LMD7 photographs and named accessory layouts",
          "checked": "2026-12-02",
          "delivery": "OEM exact LMD7 media entries and model-specific captions verified"
        },
        "sourceUrl": "https://www.leica-microsystems.com/products/light-microscopes/p/leica-lmd7/media/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Leica LMD6 / LMD7 User Manual",
        "publisher": "Leica Microsystems",
        "url": "https://opti-tech.ca/assets/literature/manuals/Leica-LMD6-LMD7-User-Manual.pdf",
        "scope": "Leica original hardware user manual listed by the Leica equipment dealer and used for the revised LMD7 physical reference. The LMD6 shares this manual. The archived cover revision and completeness of the PDF remain unverified.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "opti-tech.ca",
          "sourceLabel": "Leica LMD6 / LMD7 User Manual",
          "checked": "2026-12-02",
          "delivery": "live HTTP 200 application/pdf, 14,070,473 bytes by HEAD; dealer exact publication listing and matching project citations checked",
          "dealerModelPage": "https://opti-tech.ca/product/leica-lmd6-lmd7/"
        },
        "sourceUrl": "https://opti-tech.ca/resources/manuals/",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "Opti-Tech Scientific dealer manuals"
      }
    ],
    "notes": "Exact model/handbook identity is supported. Do not ascribe a print revision or infer all carrier/detector options from dealer file metadata."
  },
  "13-05": {
    "model": "JEOL JEM-1400 Plus",
    "photos": [
      {
        "title": "Indiana University JEM 1400plus installation photographic archive",
        "publisher": "Indiana University Electron Microscopy Center",
        "url": "https://iubemcenter.indiana.edu/equipment/microscopes/jeol-jem-1400plus/installation.html",
        "scope": "Actual Indiana installation photo sequence for the exact JEM-1400plus model, not the earlier JEM-1400 or JEOL JEM 1010.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "iubemcenter.indiana.edu",
          "sourceLabel": "Indiana University JEM 1400plus installation photographic archive",
          "checked": "2026-12-02",
          "delivery": "time-stamped institutional installation photo sequence opened and named exact model verified"
        },
        "sourceUrl": "https://iubemcenter.indiana.edu/equipment/microscopes/jeol-jem-1400plus/documentation.html",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [],
    "notes": "Verified original physical photos only. The facility documentation shelf does not yet provide the exact operator chapters; its manufacturer catalogue describes specification and is not the operator book."
  },
  "13-13": {
    "model": "Leica CM3050 S (standard cabinet, closed exterior)",
    "photos": [
      {
        "title": "Leica CM3050 S standard cabinet original cover photograph",
        "publisher": "Leica Biosystems",
        "url": "https://www.leicabiosystems.com/sites/default/files/media_product-download/2024-04/Leica_CM3050S_IFU_2v8R_en.pdf#page=1",
        "scope": "Exact manufacturer CM3050 S cabinet photo, not evidence of a particular internal microtome or specimen configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. The original copyright notice reserves reproduction rights; no separate written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "leicabiosystems.com",
          "sourceLabel": "Leica CM3050 S standard cabinet original cover photograph",
          "checked": "2026-12-02",
          "delivery": "original manufacturer IFU cover photograph and exact model title checked"
        },
        "sourceUrl": "https://www.leicabiosystems.com/us/histology-equipment/cryostats/leica-cm3050-s/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Leica CM3050 S cryostat instructions for use",
        "publisher": "Leica Biosystems",
        "url": "https://www.leicabiosystems.com/sites/default/files/media_product-download/2024-04/Leica_CM3050S_IFU_2v8R_en.pdf",
        "scope": "Full original exact manufacturer instructions for the CM3050 S. Separate installation variants/options are not asserted to match the dry, sealed exterior.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves reproduction rights; no separate written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "leicabiosystems.com",
          "sourceLabel": "Leica CM3050 S cryostat instructions for use",
          "checked": "2026-12-02",
          "delivery": "official original PDF, 88 pages; cover, order number and rights page verified",
          "pages": 88
        },
        "sourceUrl": "https://www.leicabiosystems.com/sites/default/files/media_product-download/2024-04/Leica_CM3050S_IFU_2v8R_en.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Order 14 0443 80101, v2.8 Revision R, March 2024"
      }
    ],
    "notes": "Original external model reference only; no real slicing, specimen handling or temperature control in the VR exhibit."
  },
  "15-02": {
    "model": "Nikon SMZ25 (facility-listed SMZ-25)",
    "photos": [
      {
        "title": "Nikon-published VIB–KU Leuven installed SMZ25 photograph",
        "publisher": "Nikon Corporation",
        "url": "https://downloads.microscope.healthcare.nikon.com/production/imager/productphotos/NIC-Systems/326272/Leuven-SMZ25_ec44f4f2c405bc67d4f5be9bb36fd56a.jpg",
        "scope": "The named installed SMZ25 has the same motorized zoom-body model; its pictured camera and illumination are installation-specific.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "downloads.microscope.healthcare.nikon.com",
          "sourceLabel": "Nikon-published VIB–KU Leuven installed SMZ25 photograph",
          "checked": "2026-12-02",
          "delivery": "Nikon original image displayed; exact published model and configuration distinction checked"
        },
        "sourceUrl": "https://www.microscope.healthcare.nikon.com/products/stereomicroscopes-macroscopes/smz25-smz18/specifications",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Nikon SMZ25 / SMZ18 research stereo microscope instruction manual",
        "publisher": "Nikon Corporation",
        "url": "https://brandlab.coopersurgical.com/m/10fc1dcfcbba692c/original/Nikon_SMZ25_18_Manual-pdf.pdf",
        "scope": "Manufacturer original includes exact motorized SMZ25 explicitly and separates it from manually zoomed SMZ18. Linked PDF is the specific edition present in the instrument integrator’s technical archive.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves reproduction rights; no separate written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "brandlab.coopersurgical.com",
          "sourceLabel": "Nikon SMZ25 / SMZ18 research stereo microscope instruction manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual PDF, 26,880,744 bytes; printed cover code and model-specific sections inspected"
        },
        "sourceUrl": "https://www.microscope.healthcare.nikon.com/products/stereomicroscopes-macroscopes/smz25-smz18/specifications",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "M608 E / M608EN08",
        "custodian": "CooperSurgical technical publication archive"
      }
    ],
    "notes": "Selected SMZ25 variant verified; no new camera, focus travel or optical accessories inferred from the general shared manual."
  },
  "15-09": {
    "model": "Revvity IVIS Spectrum",
    "photos": [
      {
        "title": "University of Manitoba classic PerkinElmer/Caliper IVIS Spectrum photograph",
        "publisher": "University of Manitoba Rady Faculty of Health Sciences",
        "url": "https://umanitoba.ca/health-sciences/research/central-animal-core-imaging-and-transgenic-facilities/optical-imaging",
        "scope": "Institution labels the photographed legacy unit as IVIS Spectrum, not IVIS Spectrum CT or the later Revvity IVIS Spectrum 2.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "umanitoba.ca",
          "sourceLabel": "University of Manitoba classic PerkinElmer/Caliper IVIS Spectrum photograph",
          "checked": "2026-12-02",
          "delivery": "exact named instrument photograph displayed in live institutional record"
        },
        "sourceUrl": "https://umanitoba.ca/health-sciences/research/central-animal-core-imaging-and-transgenic-facilities/optical-imaging",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Xenogen / Caliper IVIS Spectrum Hardware Manual",
        "publisher": "Xenogen Corporation, Caliper Life Sciences",
        "url": "https://www.slu.edu/medicine/medical-education/graduate-programs/biomedical-sciences/molecular-microbiology-immunology/-pdf/ivis-spectrum-manual.pdf",
        "scope": "Manufacturer original for the legacy classic non-CT IVIS Spectrum. It is neither the successor Spectrum 2 nor the separate Living Image software or CT-specific operator reference.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The original copyright notice reserves reproduction rights; no separate written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "slu.edu",
          "sourceLabel": "Xenogen / Caliper IVIS Spectrum Hardware Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual PDF, 72 pages; printed part, date, model and copyright inspected",
          "pages": 72
        },
        "sourceUrl": "https://www.slu.edu/medicine/medical-education/graduate-programs/biomedical-sciences/molecular-microbiology-immunology/-pdf/ivis-spectrum-manual.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "PN 121450, March 2007",
        "custodian": "Saint Louis University institutional archive"
      }
    ],
    "notes": "Printed March 2007 original kept distinct from later 121450 Rev 01 reproductions and from clinical/use claims."
  },
  "16-08": {
    "model": "Eppendorf Research plus / 20–200 µL yellow (3123 000 055)",
    "photos": [
      {
        "title": "Eppendorf Research plus manufacturer pipette gallery and SKU table",
        "publisher": "Eppendorf SE",
        "url": "https://www.eppendorf.com/us-en/Products/Liquid-Handling/All-Pipettes-Dispensers-Automated-Liquid-Handlers/Eppendorf-Research-plus-p-PF-534798",
        "scope": "Official gallery shows the Research plus pipette family; the same product page identifies 3123 000 055 in its variant table. The original exact SKU thumbnail could not be independently delivered here, so the gallery is not labeled exact SKU imagery.",
        "render": "link-only",
        "modelCoverage": "family-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "eppendorf.com",
          "sourceLabel": "Eppendorf Research plus manufacturer pipette gallery and SKU table",
          "checked": "2026-12-02",
          "delivery": "OEM gallery and exact SKU table opened; separate 10961511 asset delivery unverified"
        },
        "sourceUrl": "https://www.eppendorf.com/us-en/Products/Liquid-Handling/All-Pipettes-Dispensers-Automated-Liquid-Handlers/Eppendorf-Research-plus-p-PF-534798",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Eppendorf Research plus operating manual, including 20–200 µL yellow 3123 000 055",
        "publisher": "Eppendorf SE",
        "url": "https://www.eppendorf.com/product-media/doc/en/186591/Eppendorf_Liquid-Handling_Operating-manual_Research-plus_Eppendorf-Research-plus.pdf",
        "scope": "Genuine full original Research plus operation book. Its order table explicitly identifies the selected yellow 20–200 µL variable single-channel SKU, separate from other yellow volume scales.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. The original copyright notice reserves reproduction rights; no separate written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "eppendorf.com",
          "sourceLabel": "Eppendorf Research plus operating manual, including 20–200 µL yellow 3123 000 055",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual manufacturer PDF, 64 pages; copyright, printed edition and exact SKU at PDF p.60 verified",
          "pages": 64
        },
        "sourceUrl": "https://www.eppendorf.com/us-en/Products/Liquid-Handling/All-Pipettes-Dispensers-Automated-Liquid-Handlers/Eppendorf-Research-plus-p-PF-534798",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "3123 900 013-05/2024-06"
      }
    ],
    "notes": "Accurate selected SKU and scope backed by exact manual ordering table; no live pipetting or real calibration claims."
  },
  "04-07": {
    "model": "DISCO DAD 321",
    "photos": [
      {
        "title": "Harvard DISCO DAD321 SW-1 installed photo",
        "publisher": "Harvard Center for Nanoscale Systems",
        "url": "https://cns1.rc.fas.harvard.edu/facilities/docs/SOP022_r4_1_DAD321%20Dicing%20Saw%20%28SW-1%29.pdf#page=3",
        "scope": "Named installed DAD321 in Harvard Fig. 1, not the later DAD3220 or an equivalent accessory configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "cns1.rc.fas.harvard.edu",
          "sourceLabel": "Harvard DISCO DAD321 SW-1 installed photo",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; exact figure and instrument ID confirmed"
        },
        "sourceUrl": "https://cns1.rc.fas.harvard.edu/facilities/docs/SOP022_r4_1_DAD321%20Dicing%20Saw%20%28SW-1%29.pdf",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Harvard DAD321 facility operating procedure SOP022",
        "publisher": "Harvard Center for Nanoscale Systems",
        "url": "https://cns1.rc.fas.harvard.edu/facilities/docs/SOP022_r4_1_DAD321%20Dicing%20Saw%20%28SW-1%29.pdf",
        "scope": "Documented Harvard operating procedure for its SW-1 DAD321 machine, not the DISCO manufacturer book or evidence of firmware/accessory matching.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "cns1.rc.fas.harvard.edu",
          "sourceLabel": "Harvard DAD321 facility operating procedure SOP022",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; exact body model, revision and printed effective date verified"
        },
        "sourceUrl": "https://cns1.rc.fas.harvard.edu/facilities/docs/SOP022_r4_1_DAD321%20Dicing%20Saw%20%28SW-1%29.pdf",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false,
        "edition": "SOP022 Revision 4.1, effective 10 August 2013"
      }
    ],
    "notes": "DISCO’s indexed August 2006 sample named DAD321 but redirected to a product homepage during live checks. The sample is not a full operator publication; the facility procedure is labeled independently."
  },
  "04-08": {
    "model": "DISCO DAG810",
    "photos": [
      {
        "title": "Notre Dame DISCO DAG810 installed automatic grinder photograph",
        "publisher": "University of Notre Dame Nanofabrication Facility",
        "url": "https://nanofabrication.nd.edu/assets/526553/disco_grinder_user_instructions.pdf#page=1",
        "scope": "The exact DAG810 name and fascia identify the pictured Notre Dame machine. Individual installed options are not established by the exterior.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "nanofabrication.nd.edu",
          "sourceLabel": "Notre Dame DISCO DAG810 installed automatic grinder photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 public facility PDF; original p.1 photo and model marking verified"
        },
        "sourceUrl": "https://www.disco.co.jp/eg/products/grinder/dag810.html",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Notre Dame DAG810 Operating Instructions",
        "publisher": "University of Notre Dame Nanofabrication Facility",
        "url": "https://nanofabrication.nd.edu/assets/526553/disco_grinder_user_instructions.pdf",
        "scope": "Instrument-specific facility instructions for the pictured DAG810. This is not a verified original complete DISCO operator manual.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "nanofabrication.nd.edu",
          "sourceLabel": "Notre Dame DAG810 Operating Instructions",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; exact model and facility-authored instructions verified"
        },
        "sourceUrl": "https://nanofabrication.nd.edu/assets/526553/disco_grinder_user_instructions.pdf",
        "kind": "facility-operator-handbook",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "Exact operating facility document retained without attributing it to the manufacturer."
  },
  "04-10": {
    "model": "LPKF ProtoLaser R4 (candidate)",
    "photos": [
      {
        "title": "LPKF ProtoLaser R4 manufacturer press photograph",
        "publisher": "LPKF Laser & Electronics AG",
        "url": "https://www.lpkfusa.com/fileadmin/mediafiles/user_upload/news-and-press/press-downloads/2022/LPKF_PI_2170_DQ_Laser-processing_GaN_EN.pdf#page=3",
        "scope": "The manufacturer labels this product photograph ProtoLaser R4. It does not imply a particular serial, internal laser option or an exact installed configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "lpkfusa.com",
          "sourceLabel": "LPKF ProtoLaser R4 manufacturer press photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 original manufacturer press PDF, exact Fig. 2 caption and photo verified"
        },
        "sourceUrl": "https://www.lpkfusa.com/products-technologies/pcb-prototyping-equipment/products/lpkf-protolaser-r4",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [],
    "notes": "No live complete exact R4 original operator publication verified. The manufacturer flyer and press material are deliberately not classified as a handbook."
  },
  "05-02": {
    "model": "Bruker ContourGT-K (candidate)",
    "photos": [
      {
        "title": "Bruker ContourGT-K exact manufacturer photograph",
        "publisher": "Bruker Nano Surfaces",
        "url": "https://www.m3.tuc.gr/EQUIPMENT/CONTOUR%20GT-K/Datasheet.pdf#page=1",
        "scope": "Named ContourGT-K exterior in the manufacturer publication preserved by Technical University of Crete; not the later Contour X or a particular motor, lens, or turret installation.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. The publication reserves reproduction rights; no written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "m3.tuc.gr",
          "sourceLabel": "Bruker ContourGT-K exact manufacturer photograph",
          "checked": "2026-12-02",
          "delivery": "actual institution-hosted Bruker PDF; exact cover model and photo checked"
        },
        "sourceUrl": "https://ncf.uic.edu/bruker-nano-contour-gt-k-optical-profilometer/",
        "imageOrigin": "manufacturer-photograph",
        "custodian": "Technical University of Crete"
      }
    ],
    "handbooks": [
      {
        "title": "UIC Bruker Contour GT-K optical profiler user guide",
        "publisher": "University of Illinois Chicago Nanotechnology Core Facility",
        "url": "https://ncf.uic.edu/wp-content/uploads/sites/819/2022/04/Bruker-Contour-GT-K-Optical-Profiler.pdf?v=1792309150",
        "scope": "Exact model named in a public UIC institution-authored guide. It documents the UIC station, not the Bruker publishing edition or every local option.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "ncf.uic.edu",
          "sourceLabel": "UIC Bruker Contour GT-K optical profiler user guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 institution-authored PDF, 15 pages; facility links it as a user guide",
          "pages": 15
        },
        "sourceUrl": "https://ncf.uic.edu/bruker-nano-contour-gt-k-optical-profilometer/",
        "kind": "facility-operator-handbook",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "A publicly indexed original Bruker publication is explicitly marked Confidential Information. This set does not surface it, copy it, or substitute instructions for a different model."
  },
  "05-07": {
    "model": "Cascade Microtech Summit 11000B-AP · manual 200 mm",
    "photos": [
      {
        "title": "TU Wien Cascade Summit 11000B-AP front photograph",
        "publisher": "TU Wien institutional research repository",
        "url": "https://repositum.tuwien.at/bitstream/20.500.12708/4749/2/Lutzer%20Bernhard%20-%202016%20-%20Schottky%20barrier%20MOSFETs%20with%20atomic%20layer%20grown%20high-k...pdf#page=70",
        "scope": "Dissertation figure 2.10(a) identifies the exact Summit 11000B-AP front. Its measurement-system and probe accessories are installation-specific.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "repositum.tuwien.at",
          "sourceLabel": "TU Wien Cascade Summit 11000B-AP front photograph",
          "checked": "2026-12-02",
          "delivery": "actual institutional document, exact model named in text and photographic caption",
          "exactConfigurationData": "https://www.coltronics.com.au/DATA/Summit_SS.pdf#page=13"
        },
        "sourceUrl": "https://repositum.tuwien.at/bitstream/20.500.12708/4749/2/Lutzer%20Bernhard%20-%202016%20-%20Schottky%20barrier%20MOSFETs%20with%20atomic%20layer%20grown%20high-k...pdf#page=70",
        "imageOrigin": "facility-photograph",
        "credit": "Bernhard Lutzer, TU Wien institutional dissertation"
      }
    ],
    "handbooks": [
      {
        "title": "Cascade Microtech Summit 11K/12K Probe Station User’s Guide",
        "publisher": "Cascade Microtech",
        "url": "https://www.scu.edu/media/school-of-engineering/photos/cns/Cascade-11861-6-Manual.pdf",
        "scope": "Complete original shared 11K/12K manufacturer guide, including manual 11000 series. No exact 11000B-AP-specific manual, accessory list, or local chuck configuration is implied.",
        "render": "link-only",
        "modelCoverage": "family-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The publication reserves reproduction rights; no written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "scu.edu",
          "sourceLabel": "Cascade Microtech Summit 11K/12K Probe Station User’s Guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF, 107 pages and original cover/revision checked",
          "pages": 107
        },
        "sourceUrl": "https://www.scu.edu/media/school-of-engineering/photos/cns/Cascade-11861-6-Manual.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "106-914-E, Revision E, 23 August 2001",
        "custodian": "Santa Clara University School of Engineering"
      }
    ],
    "notes": "Exact AP photo and manufacturer ordering-sheet suffix verified separately. The family user guide is genuine but not an AP-specific operator publication."
  },
  "05-09": {
    "model": "PHI 5000 VersaProbe II",
    "photos": [
      {
        "title": "Texas Tech PHI 5000 VersaProbe II instrument photograph",
        "publisher": "Texas Tech University Materials Characterization Center",
        "url": "https://www.depts.ttu.edu/coe/research/mcc/specifications.php",
        "scope": "The facility places the identified photograph under its PHI 5000 VersaProbe II heading. Not the first VersaProbe, VersaProbe III, or proof of an option/accessory match.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "depts.ttu.edu",
          "sourceLabel": "Texas Tech PHI 5000 VersaProbe II instrument photograph",
          "checked": "2026-12-02",
          "delivery": "institutional exact model heading and associated image checked"
        },
        "sourceUrl": "https://www.depts.ttu.edu/coe/research/mcc/specifications.php",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Yale PHI 5000 VersaProbe II XPS basic operating procedure",
        "publisher": "Yale West Campus Materials Characterization Core",
        "url": "https://ywcmatsci.yale.edu/sites/default/files/files/Yale%20MCC%20XPS%20SOP-basic%20v1_55.pdf",
        "scope": "Actual model-specific Yale facility SOP, distinct from the PHI original private operator manual. Use the printed in-document version rather than guessing from the filename.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "ywcmatsci.yale.edu",
          "sourceLabel": "Yale PHI 5000 VersaProbe II XPS basic operating procedure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 facility PDF; exact model and printed 1.54 label verified despite v1_55 filename"
        },
        "sourceUrl": "https://ywcmatsci.yale.edu/sites/default/files/files/Yale%20MCC%20XPS%20SOP-basic%20v1_55.pdf",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false,
        "edition": "Printed Version 1.54, October 2022"
      }
    ],
    "notes": "The site’s openly licensed data reference is a dataset, not a reuse license for the instrument photograph or operating guide."
  },
  "06-01": {
    "model": "Nanoscribe Photonic Professional GT2",
    "photos": [
      {
        "title": "MIT.nano actual Nanoscribe GT2 arrival and installation photographs",
        "publisher": "MIT.nano",
        "url": "https://mitnano.mit.edu/facility-updates/nanoscribe-gt2-arrives-mitnano",
        "scope": "Exact GT2 model named and actually photographed by the destination facility, not an older GT/GT Plus variant.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "mitnano.mit.edu",
          "sourceLabel": "MIT.nano actual Nanoscribe GT2 arrival and installation photographs",
          "checked": "2026-12-02",
          "delivery": "live MIT.nano record and named original arrival photographs verified"
        },
        "sourceUrl": "https://mitnano.mit.edu/facility-updates/nanoscribe-gt2-arrives-mitnano",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "AggieFab Nanoscribe Photonic Professional GT2 facility operating document",
        "publisher": "Texas A&M AggieFab Nanofabrication Facility",
        "url": "https://aggiefab.tamu.edu/wp-content/uploads/2020/12/Equipment-Spec-Operational-Manual_Nanoscribe.pdf",
        "scope": "Texas A&M facility-authored equipment specification and operating reference names the separate Nanoscribe GT2 manufacturer book. It is not that OEM book.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "aggiefab.tamu.edu",
          "sourceLabel": "AggieFab Nanoscribe Photonic Professional GT2 facility operating document",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact facility PDF; embedded exact model title and document type verified"
        },
        "sourceUrl": "https://aggiefab.tamu.edu/equipment/nanoscribephotonicsgt2high-resolution3dprinter/",
        "kind": "facility-operator-handbook",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "The Utah facility lists the exact manufacturer handbook separately, but its literal public endpoint returns 404; earlier GT-family manuals are not substituted."
  },
  "06-04": {
    "model": "Formlabs Form 4 (candidate)",
    "photos": [
      {
        "title": "Formlabs exact Form 4 Basic Package exterior photograph",
        "publisher": "Formlabs",
        "url": "https://formlabs.com/global/products/form-4-basic-package/",
        "scope": "Official Form 4 product imagery from the selected package, not the Form 4B, 4L or another Form generation. Package items do not establish modifications to the virtual case.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "formlabs.com",
          "sourceLabel": "Formlabs exact Form 4 Basic Package exterior photograph",
          "checked": "2026-12-02",
          "delivery": "live product gallery with separate exact Form 4, 4B and 4L images"
        },
        "sourceUrl": "https://formlabs.com/global/products/form-4-basic-package/",
        "imageOrigin": "manufacturer-product-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Formlabs Form 4 Installation and Usage Instructions",
        "publisher": "Formlabs",
        "url": "https://media.formlabs.com/m/3e4df0e3abd6c913/original/-ENUS-Form-4-Manual.pdf",
        "scope": "Complete English Form 4 original information, separate on the official shelf from Form 4B, Form 4L and the quick-start handout.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The publication reserves reproduction rights; no written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "media.formlabs.com",
          "sourceLabel": "Formlabs Form 4 Installation and Usage Instructions",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual manufacturer PDF; 57 pages, printed edition-history and copyright verified",
          "pages": 57
        },
        "sourceUrl": "https://formlabs.com/support/Manuals-and-documentation/",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "REV 02, December 2025"
      }
    ],
    "notes": "Original scope matches the exact Form 4 case, not permission for any copied manual pages."
  },
  "06-08": {
    "model": "Fluigent Flow EZ",
    "photos": [
      {
        "title": "Fluigent original standalone Flow EZ photograph",
        "publisher": "Fluigent",
        "url": "https://www.fluigent.com/app/uploads/2022/01/flow-ez-no-bg-2.png",
        "scope": "Exact original labeled Flow EZ single-controller photograph. Does not certify a particular hidden pressure-range variant or a complete LineUp assembly.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "fluigent.com",
          "sourceLabel": "Fluigent original standalone Flow EZ photograph",
          "checked": "2026-12-02",
          "delivery": "manufacturer original PNG displayed and product identity verified"
        },
        "sourceUrl": "https://www.fluigent.com/research/instruments/pressure-flow-controllers/flow-ez/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Fluigent LineUp Series User Manual, including Flow EZ",
        "publisher": "Fluigent",
        "url": "https://www.fluigent.com/resources-support/support-tools/downloads/user-manuals/lineup-series-user-manual/",
        "scope": "Manufacturer exact product page links the shared LineUp guide served under that title. Includes Flow EZ, not a choice of any specific hardware range or connected module. Version and total pages of the current OEM download were not independently read.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "fluigent.com",
          "sourceLabel": "Fluigent LineUp Series User Manual, including Flow EZ",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 download attachment fluigent-user-manual-lineup-series.pdf, 1,149,044 bytes; exact manufacturer product and documentation listing verified"
        },
        "sourceUrl": "https://www.fluigent.com/research/instruments/pressure-flow-controllers/flow-ez/",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Do not attach edition or pages from a third-party mirror to an independently delivered current manufacturer download."
  },
  "06-11": {
    "model": "Jeio Tech OF-12G (forced convection oven reference)",
    "photos": [
      {
        "title": "NIST Jeio Tech OF-12G installed forced convection oven photograph",
        "publisher": "National Institute of Standards and Technology",
        "url": "https://www.nist.gov/image/jeiotechovenjpg",
        "scope": "Exact original NIST instrument record associates this closed exterior with its OF-12G. This does not show the later OF4 variants or a full external option list.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. NIST hosts and identifies this image, but an explicit named creator or republication clearance was not established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "nist.gov",
          "sourceLabel": "NIST Jeio Tech OF-12G installed forced convection oven photograph",
          "checked": "2026-12-02",
          "delivery": "live NIST image record and exact model-linked NIST tool record checked"
        },
        "sourceUrl": "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-jeio-tech-12g-forced-convection-oven",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [],
    "notes": "The legacy OEM booklet includes multiple oven models, but an independently deliverable manufacturer, institution or traceable dealer PDF was not verified. No late OF4 derivative guide was accepted."
  },
  "07-06": {
    "model": "Eppendorf 5810R",
    "photos": [
      {
        "title": "LSU Genomics Core installed Eppendorf 5810R photograph",
        "publisher": "Louisiana State University Genomics Core",
        "url": "https://genomics.lsu.edu/genomics-services-self-service.php",
        "scope": "Named original facility picture of a 5810R, not a nonrefrigerated 5810 or a different compact unit. Rotor and accessories are not visible evidence.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "genomics.lsu.edu",
          "sourceLabel": "LSU Genomics Core installed Eppendorf 5810R photograph",
          "checked": "2026-12-02",
          "delivery": "live facility image and exact instrument name verified"
        },
        "sourceUrl": "https://genomics.lsu.edu/genomics-services-self-service.php",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Eppendorf Centrifuge 5804/5804 R / 5810/5810 R operating instructions",
        "publisher": "Eppendorf SE",
        "url": "https://www.eppendorf.com/product-media/doc/en/330816/Centrifugation_Operating-manual_Centrifuge-5804-5804-R_Centrifuge-5810-5810-R.pdf",
        "scope": "Genuine complete original publication explicitly covers refrigerated 5810 R separately from the nonrefrigerated 5810 and 5804. This does not choose a virtual rotor.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The publication reserves reproduction rights; no written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "eppendorf.com",
          "sourceLabel": "Eppendorf Centrifuge 5804/5804 R / 5810/5810 R operating instructions",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 130-page manufacturer PDF; original cover, print code, rights and exact model inclusion checked",
          "pages": 130
        },
        "sourceUrl": "https://www.eppendorf.com/product-media/doc/en/330816/Centrifugation_Operating-manual_Centrifuge-5804-5804-R_Centrifuge-5810-5810-R.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "5820 900.040-09/062022"
      }
    ],
    "notes": "Exact housing reference, not a real centrifugation or specimen protocol."
  },
  "08-11": {
    "model": "LPKF ProtoMat S104 · enclosed with integrated vacuum table",
    "photos": [
      {
        "title": "LPKF ProtoMat S104 exact closed exterior product photograph",
        "publisher": "LPKF Laser & Electronics AG",
        "url": "https://www.lpkf.com/fileadmin/mediafiles/user_upload/products/pdf/DQ/flyer_lpkf_protomat_s104_en.pdf#page=1",
        "scope": "Original S104 model flyer photo, not the ProtoMat S64. Its exterior photo alone does not certify a specific internal accessory or hardware revision.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. No permission to copy, cache, embed or redistribute this material was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "lpkf.com",
          "sourceLabel": "LPKF ProtoMat S104 exact closed exterior product photograph",
          "checked": "2026-12-02",
          "delivery": "actual OEM S104 model brochure with exact photo and independent facility record verified"
        },
        "sourceUrl": "https://sharedinstruments.wvu.edu/index/pcb-milling-machine-lpkf-protomat-s104",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "LPKF ProtoMat S64/S104 User Manual",
        "publisher": "LPKF Laser & Electronics AG",
        "url": "https://highperformancerf.com/wp-content/uploads/2025/04/4566-manual-protomat-sx4-series-v2-0-en.pdf",
        "scope": "Actual full LPKF original shared publication with distinct S104 content. Archive is independent; the documentation is not an S104-only edition or physical integration certification.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. The publication reserves reproduction rights; no written permission was established.",
        "sourceAudit": {
          "method": "named-primary-publication-or-institutional-custodian-evidence",
          "sourceHost": "highperformancerf.com",
          "sourceLabel": "LPKF ProtoMat S64/S104 User Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 164-page PDF; printed title, version, explicit copyright and S104 inclusion checked",
          "pages": 164
        },
        "sourceUrl": "https://www.lpkf.com/fileadmin/mediafiles/user_upload/products/pdf/DQ/flyer_lpkf_protomat_s104_en.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Version 2.0, © 2021",
        "custodian": "High Performance RF technical source archive"
      }
    ],
    "notes": "Exact S104 exterior and genuine shared operator publication are separate from trimming, drilling, or machine operation in the virtual environment."
  },
  "02-05": {
    "model": "Raith EBPG 5200+",
    "photos": [
      {
        "title": "Penn Quattrone Nanofabrication Facility Raith EBPG 5200+ photograph",
        "publisher": "University of Pennsylvania Quattrone Nanofabrication Facility",
        "url": "https://wiki.nano.upenn.edu/wiki/images/0/0a/EBPG5200%2B_SOP.pdf#page=3",
        "scope": "The exact 5200+ facility tool is identified separately from the 5200, 5000+, or related electron-beam workstations. The pictured installation does not identify every local option.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "wiki.nano.upenn.edu",
          "sourceLabel": "Penn Quattrone Nanofabrication Facility Raith EBPG 5200+ photograph",
          "checked": "2026-12-02",
          "delivery": "actual faculty PDF and exact photo at PDF page 3 checked; HTTP 200 PDF"
        },
        "sourceUrl": "https://wiki.nano.upenn.edu/wiki/images/0/0a/EBPG5200%2B_SOP.pdf",
        "imageOrigin": "facility-photograph"
      },
      {
        "title": "Raith EBPG 5200+ at NIST NanoFab",
        "publisher": "National Institute of Standards and Technology (NIST)",
        "credit": "Photo: NIST",
        "url": "https://www.nist.gov/image/raith-ebpg-5200-electron-beam-lithography",
        "sourceUrl": "https://www.nist.gov/image/raith-ebpg-5200-electron-beam-lithography",
        "scope": "The same model at NIST, not the Penn installation used for the room model. Accessories and settings may differ.",
        "rights": "Credit: NIST. NIST permits copying/distribution of unmarked material and requests photo/image credit. No endorsement; no rights claimed for other materials.",
        "render": "link-only",
        "imageOrigin": "facility-photograph",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "sourceAudit": {
          "checked": "2026-12-02",
          "sourceHost": "nist.gov",
          "method": "official named NIST image record and explicit reuse policy",
          "evidence": "The exact image source and NanoFab installed-tool record both identify the Raith EBPG 5200+ and credit NIST. Full native PNG verified from official site.",
          "delivery": "HTTP 200, original PNG 1024×718, reproduced for the private candidate with no cropping or rescaling.",
          "rightsEvidence": [
            "https://www.nist.gov/image/raith-ebpg-5200-electron-beam-lithography",
            "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-raith-ebpg-5200-electron-beam-lithography",
            "https://www.nist.gov/copyrights-disclaimers"
          ],
          "originalSha256": "2e8e48a30242f76d57bb8366c9df8bb7ae4d10ab39f6c43ff9bb1f098f547f6e"
        }
      }
    ],
    "handbooks": [
      {
        "title": "Penn EBPG 5200+ Standard Operating Procedure",
        "publisher": "University of Pennsylvania Quattrone Nanofabrication Facility",
        "url": "https://wiki.nano.upenn.edu/wiki/images/0/0a/EBPG5200%2B_SOP.pdf",
        "scope": "Exact institution-authored 5200+ procedure, not the Raith manufacturer book. The printed current version differs from the earlier 1.0.0 repository deposit.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "wiki.nano.upenn.edu",
          "sourceLabel": "Penn EBPG 5200+ Standard Operating Procedure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 33-page PDF; exact model, printed version and date verified",
          "pages": 33
        },
        "sourceUrl": "https://wiki.nano.upenn.edu/wiki/images/0/0a/EBPG5200%2B_SOP.pdf",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false,
        "edition": "Version 1.1.1, updated 11 December 2024"
      }
    ],
    "notes": "Original manufacturer handbook not established; an identifiable public institution-authored SOP is labeled separately."
  },
  "03-06": {
    "model": "Veeco CNT Fiji G2 · standard load-lock exterior (static teaching mockup)",
    "photos": [
      {
        "title": "University of Florida Veeco Fiji G2 PEALD installed exterior photograph",
        "publisher": "University of Florida Nanoscale Research Facility",
        "url": "https://nrf.aux.eng.ufl.edu/_files/documents/19305.pdf#page=2",
        "scope": "The institution labels its Fiji G2 load-lock unit, not the Fiji G2.2, Fiji G2 DX, or a fully confirmed accessory configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nrf.aux.eng.ufl.edu",
          "sourceLabel": "University of Florida Veeco Fiji G2 PEALD installed exterior photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF, exact installed G2 model and load-lock photo checked"
        },
        "sourceUrl": "https://nrf.aux.eng.ufl.edu/_files/documents/19305.pdf",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "University of Florida Veeco Fiji G2 PEALD facility guide",
        "publisher": "University of Florida Nanoscale Research Facility",
        "url": "https://nrf.aux.eng.ufl.edu/_files/documents/19305.pdf",
        "scope": "Site-specific exact G2 operating document. It neither establishes a complete manufacturer book nor authenticates a G2.2 variant for the virtual shell.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nrf.aux.eng.ufl.edu",
          "sourceLabel": "University of Florida Veeco Fiji G2 PEALD facility guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 13-page facility PDF; in-document exact name and printed revision/date checked",
          "pages": 13
        },
        "sourceUrl": "https://nrf.aux.eng.ufl.edu/_files/documents/19305.pdf",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false,
        "edition": "Revision 1.0, 1 October 2025"
      }
    ],
    "notes": "The indexed EPFL manufacturer manuscript is titled Fiji G2.2 internally and returns a live 404. No G2 manufacturer handbook or complete configuration documents inferred from that separate variant."
  },
  "03-10": {
    "model": "Ney Vulcan 3-1750",
    "photos": [
      {
        "title": "UC Santa Barbara Ney Vulcan 3-1750 installed box furnace photograph",
        "publisher": "UC Santa Barbara California NanoSystems Institute",
        "url": "https://www.cnsi.ucsb.edu/facilities/equipment/ney-vulcan-3-1750-box-furnace",
        "scope": "Exact named furnace shown by its facility. The photo is not proof that its electrical suffix, temperature configuration or serial is implemented in the virtual cabinet.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cnsi.ucsb.edu",
          "sourceLabel": "UC Santa Barbara Ney Vulcan 3-1750 installed box furnace photograph",
          "checked": "2026-12-02",
          "delivery": "active facility record and named exact photograph checked"
        },
        "sourceUrl": "https://www.cnsi.ucsb.edu/facilities/equipment/ney-vulcan-3-1750-box-furnace",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Dentsply Vulcan-Series Multi-Stage Programmable Burnout Furnaces Owner and Operator’s Manual",
        "publisher": "Dentsply",
        "url": "https://www.dentsplysirona.com/content/dam/dentsply/pim/manufacturer/Prosthetics/Laboratory_Supplies/Investing__Burnout/Equipment/Burnout_Furnaces_multistage_programable/Burnout-Furnaces-multistage-programable-buvaabl-manual-pdf-en-1402",
        "scope": "Original shared manufacturer book explicitly lists 3-1750 separately from 3-1750A, with dimensional data and separate model coverage; not the different 3-550 cover configuration.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "dentsplysirona.com",
          "sourceLabel": "Dentsply Vulcan-Series Multi-Stage Programmable Burnout Furnaces Owner and Operator’s Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual OEM PDF; 92 pages, printed model list and dimension chapter verified",
          "pages": 92
        },
        "sourceUrl": "https://www.dentsplysirona.com/content/dam/dentsply/pim/manufacturer/Prosthetics/Laboratory_Supplies/Investing__Burnout/Equipment/Burnout_Furnaces_multistage_programable/Burnout-Furnaces-multistage-programable-buvaabl-manual-pdf-en-1402",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true
      }
    ],
    "notes": "The live manufacturer file serves a shared multi-model book. A filename asset suffix is not an asserted print revision."
  },
  "03-11": {
    "model": "Modular Process Technology RTP-600xp / de-energized reference",
    "photos": [
      {
        "title": "NIST NanoFab exact RTP-600xp front photograph",
        "publisher": "National Institute of Standards and Technology",
        "url": "https://www.nist.gov/system/files/documents/2017/05/09/ModularProcessTechnology_RTP-600xp_RapidThermalAnneal_USERMANUAL_v1.pdf#page=5",
        "scope": "Exact model and corresponding illustrated front identified in the NIST NanoFab user publication; the image has no confirmed reuse grant separate from the document.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. The NIST source is public, but authorship or separate reuse of the particular photo was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nist.gov",
          "sourceLabel": "NIST NanoFab exact RTP-600xp front photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual NIST equipment PDF; model and indexed front image checked",
          "generalRightsNotice": "https://www.nist.gov/copyrights-disclaimers"
        },
        "sourceUrl": "https://www.nist.gov/system/files/documents/2017/05/09/ModularProcessTechnology_RTP-600xp_RapidThermalAnneal_USERMANUAL_v1.pdf",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "MPT RTP-600xp original operator documentation",
        "publisher": "Modular Process Technology Corp.",
        "url": "https://kb.encs.vancouver.wsu.edu/wp-content/uploads/sites/7/2023/08/rtp600xp_manual-1.pdf",
        "scope": "Original manufacturer RTP-600xp operator publication from an institutional engineering archive. It is separate from NIST’s short local guide.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "kb.encs.vancouver.wsu.edu",
          "sourceLabel": "MPT RTP-600xp original operator documentation",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 187-page PDF; printed footer PC/model and document identification verified",
          "pages": 187
        },
        "sourceUrl": "https://kb.encs.vancouver.wsu.edu/wp-content/uploads/sites/7/2023/08/rtp600xp_manual-1.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "MAN-600xp-OPER-3.0, 30 April 2003",
        "custodian": "Washington State University Vancouver Engineering and Computer Science"
      },
      {
        "title": "NIST NanoFab RTP-600xp local Users Manual",
        "publisher": "National Institute of Standards and Technology",
        "url": "https://www.nist.gov/system/files/documents/2017/05/09/ModularProcessTechnology_RTP-600xp_RapidThermalAnneal_USERMANUAL_v1.pdf",
        "scope": "Short site-specific NIST operator guide for its RTP-600xp (Coral RTA) installation. This is not the full Modular Process Technology manual, and its complete figures were not separately cleared.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. NIST’s general permission for unmarked materials does not establish separate third-party rights in included machine illustrations and screen content.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nist.gov",
          "sourceLabel": "NIST NanoFab RTP-600xp local Users Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 9-page NIST PDF; exact model, local origin and printed version verified",
          "pages": 9,
          "generalRightsNotice": "https://www.nist.gov/copyrights-disclaimers"
        },
        "sourceUrl": "https://www.nist.gov/system/files/documents/2017/05/09/ModularProcessTechnology_RTP-600xp_RapidThermalAnneal_USERMANUAL_v1.pdf",
        "kind": "facility-operator-handbook",
        "publisherRole": "facility",
        "completePublication": false,
        "edition": "Version 1.0"
      }
    ],
    "notes": "The short NIST guide and original manufacturer book are independently authenticated. Neither is cleared here as a whole for local reproduction."
  },
  "08-01": {
    "model": "West Bond 7700E",
    "photos": [
      {
        "title": "UC Davis West Bond 7700E installed ball-bonder photograph",
        "publisher": "University of California, Davis Center for Nano-MicroManufacturing",
        "url": "https://cnm2.ucdavis.edu/equipment/west-bond-7700e-ball-bonder",
        "scope": "Facility identifies the West Bond 7700E instrument under that exact model heading. Attached optics, fixture and bonding accessories may differ.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cnm2.ucdavis.edu",
          "sourceLabel": "UC Davis West Bond 7700E installed ball-bonder photograph",
          "checked": "2026-12-02",
          "delivery": "active facility exact model and associated installed photograph checked"
        },
        "sourceUrl": "https://cnm2.ucdavis.edu/equipment/west-bond-7700e-ball-bonder",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "West Bond 747677E series instruction manual, including 7700E Ball Bonder",
        "publisher": "West Bond",
        "url": "https://smif.pratt.duke.edu/sites/smif.pratt.duke.edu/files/operating/WIBO1%20Equipment%20Manual.pdf",
        "scope": "Manufacturer original shared series publication explicitly distinguishes and describes the 7700E Ball Bonder; not an exact-only standalone publication or the unrelated 7700D.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "smif.pratt.duke.edu",
          "sourceLabel": "West Bond 747677E series instruction manual, including 7700E Ball Bonder",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual institutional PDF; original publisher, copyright and the explicit 7700E inclusion checked"
        },
        "sourceUrl": "https://smif.pratt.duke.edu/sites/smif.pratt.duke.edu/files/operating/WIBO1%20Equipment%20Manual.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "2013 copyright edition; 747677E series",
        "custodian": "Duke Shared Materials Instrumentation Facility"
      }
    ],
    "notes": "Original shared manufacturer guide and separately verified exact photograph. Do not conflate original machine and facility-specific optional tooling."
  },
  "09-08": {
    "model": "Keysight PNA-X N5247B · two-port option 201",
    "photos": [],
    "handbooks": [
      {
        "title": "Keysight N5247B 2-port and 4-port PNA-X service guide",
        "publisher": "Keysight Technologies",
        "url": "https://www.keysight.com/jo/en/assets/9018-04565/service-manuals/9018-04565.pdf",
        "scope": "Original manufacturer service guide explicitly distinguishes N5247B Option 201 and the 4-port variants. This is a service and configuration publication, not a complete operator handbook.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "keysight.com",
          "sourceLabel": "Keysight N5247B 2-port and 4-port PNA-X service guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual OEM PDF, 66,468,784 bytes by HEAD; model and Option 201 from cited manufacturer PDF sections",
          "variantPage": "https://www.keysight.com/jo/en/assets/9018-04565/service-manuals/9018-04565.pdf#page=161",
          "publisherAssetId": "9018-04565"
        },
        "sourceUrl": "https://www.keysight.com/in/en/product/N5247B/pna-x-microwave-network-analyzer-900-hz-10-mhz-67-ghz.html",
        "kind": "service-manual",
        "publisherRole": "manufacturer",
        "completePublication": false
      },
      {
        "title": "Keysight PNA-X original online help: N5247B configuration entry",
        "publisher": "Keysight Technologies",
        "url": "https://helpfiles.keysight.com/csg/NA520xA/Support/Configurations.htm",
        "scope": "Manufacturer-hosted reference chapter enumerates Option 201 and its two-port configuration. One help chapter, not a downloadable complete book.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "helpfiles.keysight.com",
          "sourceLabel": "Keysight PNA-X original online help: N5247B configuration entry",
          "checked": "2026-12-02",
          "delivery": "live OEM web-help section, exact configuration selection independently checked"
        },
        "sourceUrl": "https://helpfiles.keysight.com/csg/NA520xA/Support/Configurations.htm",
        "kind": "web-manual",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "The named N5247B tour image depicts another port layout, and product imagery did not establish the 201 variant. No photograph is substituted."
  },
  "10-04": {
    "model": "HEKA EPC 10 USB",
    "photos": [
      {
        "title": "HEKA EPC 10 USB official hardware front photograph",
        "publisher": "HEKA Elektronik",
        "url": "https://www.heka.com/downloads/hardware/manual/m_epc10.pdf#page=21",
        "scope": "Manufacturer figure identifies the EPC 10 USB amplifier. It does not certify a current 3.0 machine generation, physical headstage accessories, or a different control/USB interface.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "heka.com",
          "sourceLabel": "HEKA EPC 10 USB official hardware front photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 manufacturer PDF; exact model identified in original photograph"
        },
        "sourceUrl": "https://www.heka.com/downloads/hardware/manual/m_epc10.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "HEKA EPC 10 USB hardware manual",
        "publisher": "HEKA Elektronik",
        "url": "https://www.heka.com/downloads/hardware/manual/m_epc10.pdf",
        "scope": "Full manufacturer hardware reference for the EPC 10 USB design. Publication Version 3.1 is the manual edition, not a claim identifying the modeled product as EPC 10 USB 3.0.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "heka.com",
          "sourceLabel": "HEKA EPC 10 USB hardware manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 103-page OEM PDF; printed title, edition and exact named hardware checked",
          "pages": 103
        },
        "sourceUrl": "https://www.heka.com/downloads/hardware/manual/m_epc10.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Version 3.1"
      }
    ],
    "notes": "Actual manufacturer hardware manual, separate from its Patchmaster applications and from a live biological recording procedure."
  },
  "10-08": {
    "model": "Sutter BV-10-D · stationary stereo-head documentary model",
    "photos": [
      {
        "title": "Sutter 2025 catalog photograph of BV-10-D with 40× stereo microscope",
        "publisher": "Sutter Instrument Company",
        "url": "https://www.sutter.com/hubfs/WEB%20-%20PDF%20Files/Sutter%20Instrument%20Product%20Catalog%202025.pdf?hsLang=en#page=182",
        "scope": "The original Sutter catalog explicitly identifies the pictured BV-10-D with 40× head. It does not imply the older 80× head, the BV-10-E meter, or an active equipment model.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "sutter.com",
          "sourceLabel": "Sutter 2025 catalog photograph of BV-10-D with 40× stereo microscope",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 original OEM catalog PDF, 25,688,158 B; photo caption identifies exact BV-10-D 40×"
        },
        "sourceUrl": "https://www.sutter.com/microinjection/bv-10",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Sutter BV-10 Micropipette Beveler Operation Manual",
        "publisher": "Sutter Instrument Company",
        "url": "https://www.sutter.com/hubfs/WEB%20-%20Manuals/BV-10_OpMan.pdf",
        "scope": "Original shared BV-10 book distinguishes BV-10-D from BV-10-E and specifies the chosen 40× stereo-head subtype, not the old 80× history.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "sutter.com",
          "sourceLabel": "Sutter BV-10 Micropipette Beveler Operation Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual OEM PDF, 38 pages, model tables and printed edition verified",
          "pages": 38
        },
        "sourceUrl": "https://www.sutter.com/microinjection/bv-10",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Revision 3.00, 23 April 2018"
      }
    ],
    "notes": "Manufacturer captions support the 40× BV-10-D identity. No operational claim is made for the documentary exterior."
  },
  "11-03": {
    "model": "Doric OTPG",
    "photos": [
      {
        "title": "Doric’s original OTPG_4 four-channel product photograph",
        "publisher": "Doric Lenses",
        "url": "https://neuro.doriclenses.com/cdn/shop/files/otpg4_v2_480x_8c93d904-eb8e-40ec-b92f-f5b34169c380.jpg?v=1757428888",
        "scope": "The original maker asset corresponds to the four-channel OTPG_4, not the separate eight-channel package. No actual instrument cabling or generation feature is implied.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "neuro.doriclenses.com",
          "sourceLabel": "Doric’s original OTPG_4 four-channel product photograph",
          "checked": "2026-12-02",
          "delivery": "manufacturer original photo displayed and four-channel product identification verified"
        },
        "sourceUrl": "https://neuro.doriclenses.com/products/otpg",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [],
    "notes": "Manufacturer’s original six-page version 1.2.2 was authenticated by its printed title and four-/eight-channel coverage, but direct publisher file returned HTTP 406 on two delivery attempts. Active source access is not asserted."
  },
  "14-06": {
    "model": "TA Instruments DMA Q800 / standard furnace / film tension",
    "photos": [
      {
        "title": "Stony Brook TA Instruments DMA Q800 laboratory photograph",
        "publisher": "Stony Brook University ThINC",
        "url": "https://www.stonybrook.edu/commcms/thinc/_pdf/ThINC_Brochure_Single_Pages.pdf#page=7",
        "scope": "Actual facility brochure identifies the TA DMA Q800. The exact film fixture or accessory set is not proved by the photograph.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "stonybrook.edu",
          "sourceLabel": "Stony Brook TA Instruments DMA Q800 laboratory photograph",
          "checked": "2026-12-02",
          "delivery": "institutional original PDF and exact model caption/photograph viewed"
        },
        "sourceUrl": "https://www.stonybrook.edu/commcms/thinc/_pdf/ThINC_Brochure_Single_Pages.pdf#page=7",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "TA Instruments Q Series DMA Getting Started Guide: Q800",
        "publisher": "TA Instruments – Waters",
        "url": "https://me.jhu.edu/nguyenlab/lib/exe/fetch.php?media=qdmagetstart.pdf",
        "scope": "Genuine original TA publication covers the Q800 family design, not an independent calibration of the selected film fixture or a differently titled complete user handbook.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "me.jhu.edu",
          "sourceLabel": "TA Instruments Q Series DMA Getting Started Guide: Q800",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual original PDF; printed Revision J, May 2014 and Q800 explicit coverage verified"
        },
        "sourceUrl": "https://me.jhu.edu/nguyenlab/lib/exe/fetch.php?media=qdmagetstart.pdf",
        "kind": "getting-started-guide",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Revision J, issued May 2014",
        "custodian": "Johns Hopkins University Nguyen Lab"
      }
    ],
    "notes": "This is a correctly named complete getting-started publication, not a claim of full exclusive Q800 operator content."
  },
  "14-08": {
    "model": "TA Instruments Q20 / manual lid and pans",
    "photos": [
      {
        "title": "University of Nebraska at Kearney TA Instruments Q20 DSC facility photograph",
        "publisher": "University of Nebraska at Kearney INSPrE Core",
        "url": "https://www.unk.edu/academics/research/inspre-core/index.php",
        "scope": "The facility explicitly labels the photographed Q20 body and separate RCS 40 cooler. The cooler is not part of the virtual station’s claimed configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "unk.edu",
          "sourceLabel": "University of Nebraska at Kearney TA Instruments Q20 DSC facility photograph",
          "checked": "2026-12-02",
          "delivery": "named exact Q20 facility photograph and accessory label checked"
        },
        "sourceUrl": "https://www.unk.edu/academics/research/inspre-core/index.php",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "TA Instruments DSC Q Series Getting Started Guide, including manual-lid Q20",
        "publisher": "TA Instruments – Waters",
        "url": "https://engineering.tamu.edu/mechanical/_files/_documents/_content-documents/ta_dscq1000_manual1.pdf",
        "scope": "Genuine source distinguishes Q20 manually handled lids from Auto Q20, and also covers other Q-series models. The complete getting-started book is not an exclusive Q20 operator manual.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "engineering.tamu.edu",
          "sourceLabel": "TA Instruments DSC Q Series Getting Started Guide, including manual-lid Q20",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual original 76-page PDF; revised cover and Q20 versus Auto Q20 lid distinction verified",
          "pages": 76
        },
        "sourceUrl": "https://engineering.tamu.edu/mechanical/_files/_documents/_content-documents/ta_dscq1000_manual1.pdf",
        "kind": "getting-started-guide",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Revision N, issued January 2007",
        "custodian": "Texas A&M University Mechanical Engineering"
      }
    ],
    "notes": "Separate Q20 cooler visibility does not imply that option is installed or that the cold exhibit has a physical heating process."
  },
  "16-07": {
    "model": "Fisher Scientific Isotemp GPD 05 · 5 L 15375877, clear gable cover",
    "photos": [
      {
        "title": "Fisher Isotemp GPD 05 SKU 15375877 original product photograph",
        "publisher": "Fisher Scientific",
        "url": "https://assets.fishersci.com/TFS-Assets/CCG/Fisher-Scientific/product-images/FSGPD05-STD-00-1280x1280.jpeg-650.jpg",
        "scope": "Original labeled GPD05 asset matched to Fisher’s 5 L 15375877 table and shown clear gable cover, not a similarly shaped 2 L bath.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "assets.fishersci.com",
          "sourceLabel": "Fisher Isotemp GPD 05 SKU 15375877 original product photograph",
          "checked": "2026-12-02",
          "delivery": "actual manufacturer JPEG displayed; UK Fisher SKU/data row and clear lid checked"
        },
        "sourceUrl": "https://www.fishersci.co.uk/shop/products/isotemp-general-purpose-water-baths/15375877",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Fisher Scientific Isotemp Shaking and General Purpose Water Baths User’s Manual",
        "publisher": "Fisher Scientific",
        "url": "https://www.fishersci.co.uk/webfiles/uk/web-docs/U01318%20Fisher%20Isotemp_EN.pdf",
        "scope": "Original manufacturer book explicitly includes GPD 05 among separately identified general-purpose and shaking variants. It is not a model-specific evaluation of the virtual dry vessel.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "fishersci.co.uk",
          "sourceLabel": "Fisher Scientific Isotemp Shaking and General Purpose Water Baths User’s Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 68-page original PDF; printed edition and exact GPD 05 row verified",
          "pages": 68
        },
        "sourceUrl": "https://www.fishersci.co.uk/shop/products/isotemp-general-purpose-water-baths/15375877",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "U01318, Rev. 04/04/2016"
      }
    ],
    "notes": "Both the exact SKU and manual-model inclusion were independently checked; document listed external only."
  },
  "02-06": {
    "model": "ASML PAS5500/275D",
    "photos": [
      {
        "title": "NIST NanoFab ASML PAS5500/275D installed stepper photograph",
        "publisher": "National Institute of Standards and Technology",
        "url": "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-asml-pas5500275d-stepper",
        "scope": "NIST explicitly labels the installed /275D model, not a different PAS 5500 suffix. No evidence for a particular hidden optical train or matching machine serial.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. The institution hosts the photograph, but no author credit or affirmative reuse evidence for this specific image was established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nist.gov",
          "sourceLabel": "NIST NanoFab ASML PAS5500/275D installed stepper photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 institution page and HTTP 200 displayed WebP; model-exact photo caption confirmed",
          "generalRightsNotice": "https://www.nist.gov/copyrights-disclaimers"
        },
        "sourceUrl": "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-asml-pas5500275d-stepper",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [],
    "notes": "No publicly delivered original /275D operator handbook was established. The tool listing and family product page are not operating publications."
  },
  "03-07": {
    "model": "Oxford Plasmalab 80 Plus PECVD cabinet / visual reference",
    "photos": [
      {
        "title": "Texas A&M installed Oxford Plasmalab 80 Plus PECVD photograph",
        "publisher": "Texas A&M AggieFab Nanofabrication Facility",
        "url": "https://aggiefab.tamu.edu/wp-content/uploads/2020/04/Equipment-Spec-Oxford-PECVD-Plasmalab-80Plus.pdf#page=3",
        "scope": "The facility identifies this Oxford 80 Plus as its PECVD installation, not the similarly named 80 Plus RIE. The local cabinet photograph is not proof of any other factory configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "aggiefab.tamu.edu",
          "sourceLabel": "Texas A&M installed Oxford Plasmalab 80 Plus PECVD photograph",
          "checked": "2026-12-02",
          "delivery": "Live institution exact-model page and HTTP 200 eight-page local PDF with same-unit photo at PDF page 3"
        },
        "sourceUrl": "https://aggiefab.tamu.edu/equipment/oxford-plasmalab80plus-pecvd/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Oxford PECVD Plasmalab 80 Plus facility equipment specification and SOP",
        "publisher": "Texas A&M AggieFab Nanofabrication Facility",
        "url": "https://aggiefab.tamu.edu/wp-content/uploads/2020/04/Equipment-Spec-Oxford-PECVD-Plasmalab-80Plus.pdf",
        "scope": "The facility-authored SOP is for the exact installed 80 Plus PECVD. It identifies a distinct factory work-order manual; the site SOP does not reproduce that entire manual.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "aggiefab.tamu.edu",
          "sourceLabel": "Oxford PECVD Plasmalab 80 Plus facility equipment specification and SOP",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 PDF; eight-page live AggieFab document with separate OEM work-order 94-219873 mentioned",
          "pages": 8
        },
        "sourceUrl": "https://aggiefab.tamu.edu/equipment/oxford-plasmalab80plus-pecvd/",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "The factory manual cited by the exact AggieFab SOP is not publicly authenticated here. A separately scanned Oxford 80 installation archive is not substituted for it."
  },
  "04-01": {
    "model": "Oxford PlasmaPro 80 RIE",
    "photos": [
      {
        "title": "Oxford PlasmaPro 80 RIE-PE etcher at NIST NanoFab",
        "publisher": "National Institute of Standards and Technology (NIST)",
        "url": "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-reactive-ion-etcher-oxford-rie-plasmapro-80",
        "scope": "Photograph of the installed NIST NanoFab PlasmaPro 80; the physical Oxford face badge says PlasmaPro 80 RIE-PE. Reference for the revised exterior, not proof of every Oxford tool option.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "NIST allows copying/distribution of unmarked material with appropriate image credits requested; this exact photo is explicitly credited to NIST. This source entry is still link-only, with no NIST endorsement implied.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nist.gov",
          "sourceLabel": "Oxford PlasmaPro 80 RIE-PE etcher at NIST NanoFab",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 official listing with explicit Credit: NIST, original PNG 705,088 bytes and model badge independently checked",
          "originalUrl": "https://www.nist.gov/sites/default/files/images/2025/03/19/Oxford-RIE-PlasmaPro-80-Etcher.png",
          "generalRightsNotice": "https://www.nist.gov/copyrights-disclaimers"
        },
        "sourceUrl": "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-reactive-ion-etcher-oxford-rie-plasmapro-80",
        "imageOrigin": "facility-photograph",
        "credit": "Photo: NIST"
      }
    ],
    "handbooks": [
      {
        "title": "Oxford Instruments PlasmaPro 80 Operator Manual: original instructions",
        "publisher": "Oxford Instruments Plasma Technology",
        "url": "https://atc.zju.edu.cn/upload/file/20240426/1714122023138763.pdf",
        "scope": "Authentic Oxford operator volume for a PlasmaPro 80 with Zhejiang University serial/work order 94-816703. Its separate service, site-interface, system diagrams and third-party manuals are not part of this book. It does not document every option installed on the NIST RIE-PE.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "different-installation",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "atc.zju.edu.cn",
          "sourceLabel": "Oxford Instruments PlasmaPro 80 Operator Manual: original instructions",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual OEM PDF, 17,802,528 bytes; cover issue/date and printed unique work order verified"
        },
        "sourceUrl": "https://atc.zju.edu.cn/upload/file/20240426/1714122023138763.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Issue 01, December 2020",
        "custodian": "Zhejiang University Analytical and Testing Center"
      }
    ],
    "notes": "Photo and publication are from different identified installations. Only the individual agency-credited photograph has a verified reuse basis; owner documentation remains external."
  },
  "05-12": {
    "model": "Rigaku D/Max-B / UNL Co Kα Bragg–Brentano variant",
    "photos": [
      {
        "title": "University of Nebraska–Lincoln installed Rigaku D/Max-B cobalt configuration",
        "publisher": "University of Nebraska–Lincoln X-Ray Structural Characterization Facility",
        "url": "https://xrayfacility.unl.edu/equipment/rigaku-dmax-b/",
        "scope": "Exact named D/Max-B installation and cobalt source are independently identified by the institution, not assumed from the cabinet or a photo of a Cr-source D/Max-B.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-installed-reference",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "xrayfacility.unl.edu",
          "sourceLabel": "University of Nebraska–Lincoln installed Rigaku D/Max-B cobalt configuration",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 primary exact-model and installed configuration page; HTTP 200 associated JPEG"
        },
        "sourceUrl": "https://xrayfacility.unl.edu/equipment/rigaku-dmax-b/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "UNL X-Ray Diffraction data file access: D/Max-B section",
        "publisher": "University of Nebraska–Lincoln X-Ray Structural Characterization Facility",
        "url": "https://xrayfacility.unl.edu/sites/unl.edu.research.nebraska-center-for-materials-and-nanoscience.x-ray/files/media/file/xrd_access_and_format_conversion.pdf#page=2",
        "scope": "Exact local Rigaku D/Max-B data-file and format reference, distinct from the facility’s other instruments. It is a post-processing guide, not an OEM operating or X-ray safety manual.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-installed-reference",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "xrayfacility.unl.edu",
          "sourceLabel": "UNL X-Ray Diffraction data file access: D/Max-B section",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual five-page facility PDF; D/Max-B section at PDF page 2",
          "pages": 5
        },
        "sourceUrl": "https://xrayfacility.unl.edu/equipment/rigaku-dmax-b/",
        "kind": "facility-data-guide",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "The old indexed UNL technical-specification PDF returned live 404. The verified facility photograph and data guide do not fill the absent manufacturer operator handbook."
  },
  "06-07": {
    "model": "Fluigent MFCS-EZ / EX (lock selected channel)",
    "photos": [
      {
        "title": "Fluigent MFCS manufacturer cabinet image",
        "publisher": "Fluigent",
        "url": "https://www.fluigent.com/app/uploads/2022/01/web_mfcs.png",
        "scope": "Manufacturer image of the capped standalone MFCS enclosure used as an exterior reference. The photograph alone does not verify the channel count or establish the other EX configuration.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "case-only-not-channel-config",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "fluigent.com",
          "sourceLabel": "Fluigent MFCS manufacturer cabinet image",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 official PNG; cross-reference with exact MFCS-EZ manufacturer dimensions and independent shared model listing"
        },
        "sourceUrl": "https://www.fluigent.com/research/instruments/pressure-flow-controllers/mfcs-series/",
        "imageOrigin": "manufacturer-reference-image"
      }
    ],
    "handbooks": [
      {
        "title": "Fluigent MFCS Series User Manual, including MFCS-EZ and MFCS-EX",
        "publisher": "Fluigent",
        "url": "https://www.fluigent.com/resources-support/support-tools/downloads/user-manuals/mfcs-series-user-manual/",
        "scope": "Manufacturer-issued shared hardware book explicitly names the EZ and EX separately. Revised exterior scope is the sealed MFCS-EZ, not an executable EX or fluid model.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "fluigent.com",
          "sourceLabel": "Fluigent MFCS Series User Manual, including MFCS-EZ and MFCS-EX",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 official extensionless application/octet-stream attachment, filename mfcs-series-user-manual.pdf; 2,009,944 bytes"
        },
        "sourceUrl": "https://www.fluigent.com/resources-support/support-tools/downloads/",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true
      }
    ],
    "notes": "Publication revision and page count are unverified; neither is inferred from upload date or an indexed older edition."
  },
  "06-12": {
    "model": "CellScale MicroTester G2",
    "photos": [
      {
        "title": "CellScale MicroTester G2 manufacturer exterior image",
        "publisher": "CellScale Biomaterials Testing",
        "url": "https://cellscale.com/wp-content/uploads/2026/05/microtester-g2-model.webp",
        "scope": "Manufacturer entry identifies the exact G2 beside the explicitly different LT. This does not prove a particular camera/accessory configuration or motion in the exhibit.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cellscale.com",
          "sourceLabel": "CellScale MicroTester G2 manufacturer exterior image",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual CellScale WebP, 156,572 bytes; associated exact G2 proper model description"
        },
        "sourceUrl": "https://cellscale.com/products/mechanical-testers/microtester/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "CellScale MicroTester G2 brochure",
        "publisher": "CellScale Biomaterials Testing",
        "url": "https://www.wpi-europe.com/downloads/content/MicroTester%20G2%20Brochure.pdf",
        "scope": "Manufacturer’s exact model overview and configuration reference, distributor-hosted. It is a two-page brochure, not the MicroTester G2 User Manual.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "wpi-europe.com",
          "sourceLabel": "CellScale MicroTester G2 brochure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual two-page brochure PDF, 1,586,106 bytes; separately checked from failed old manual URL",
          "pages": 2
        },
        "sourceUrl": "https://www.wpi-europe.com/downloads/content/MicroTester%20G2%20Brochure.pdf",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "World Precision Instruments Europe"
      }
    ],
    "notes": "The original User Manual is indexed under older and newer CellScale covers, but both canonical hostname variants returned live 404. No broken or unofficial full handbook substituted."
  },
  "08-04": {
    "model": "Finetech FINEPLACER lambda A7 · manual VAS and pivot arm",
    "photos": [
      {
        "title": "Finetech FINEPLACER lambda legacy family photograph in brochure",
        "publisher": "Finetech GmbH & Co. KG",
        "url": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2023/11/FINEPLACER_lambda_specifications_en.pdf#page=1",
        "scope": "Legacy lambda photograph supports the shared exterior and Vision Alignment System. The brochure image alone does not identify the A7 precision optics, A6/A7+ configuration, or optional equipment.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "legacy-family-exterior",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "epfl.ch",
          "sourceLabel": "Finetech FINEPLACER lambda legacy family photograph in brochure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 OEM brochure at official institutional repository EPFL; two pages, front image on page 1"
        },
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2023/11/FINEPLACER_lambda_specifications_en.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Finetech FINEPLACER lambda Sub-Micron Bonding System Operator’s Manual",
        "publisher": "Finetech GmbH & Co. KG",
        "url": "https://mpt.eecs.yorku.ca/wp-content/uploads/2019/11/Operators-Manual.pdf",
        "scope": "The original shared base-machine book explicitly distinguishes A6, A7 and A7+ and models A6/A7 layout. Optional-module manuals and customer-specific configurations are separate.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "mpt.eecs.yorku.ca",
          "sourceLabel": "Finetech FINEPLACER lambda Sub-Micron Bonding System Operator’s Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 45-page OEM PDF; cover title, printed revision, A7 subsection and chapter inventory checked",
          "pages": 45
        },
        "sourceUrl": "https://mpt.eecs.yorku.ca/wp-content/uploads/2019/11/Operators-Manual.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Revision 1.1",
        "custodian": "York University Microfabrication Prototyping Laboratory"
      }
    ],
    "notes": "Exact A7 inclusion is established in the original book, independently of the family-only legacy photo."
  },
  "08-08": {
    "model": "AMADA WELD TECH laser seam welding workstation (model pending)",
    "photos": [
      {
        "title": "AMADA WL-300A Galvo laser workstation manufacturer variant gallery",
        "publisher": "AMADA WELD TECH",
        "url": "https://amadaweldtech.com/product/wl-300a-laser-welding-workstation/",
        "scope": "The exact WL-300A model was used for the sealed revised exterior, not asserted as a purchased or verified base-register machine. Manufacturer gallery covers distinct console/door variants; scope is the documented model, not any option.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "revised-exterior-model-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "amadaweldtech.com",
          "sourceLabel": "AMADA WL-300A Galvo laser workstation manufacturer variant gallery",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 official exact-WL-300A device page with manufacturer photographs/variant labels"
        },
        "sourceUrl": "https://amadaweldtech.com/product/wl-300a-laser-welding-workstation/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "AMADA WL-300A Galvo Laser Welding Workstation Operation Manual",
        "publisher": "AMADA WELD TECH",
        "url": "https://amadaweldtech.com/wp-content/uploads/2024/05/990-949-WL-300A-Galvo-Laser-Workstation-Manual.pdf",
        "scope": "Exact manufacturer publication for the modeled WL-300A. It does not resolve the broader register model-pending record and is not permission to operate, configure or reproduce the original laser system.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "revised-exterior-model-only",
        "rights": "Link only. The original publication expressly restricts reproduction, storage and transmission without written manufacturer permission.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "amadaweldtech.com",
          "sourceLabel": "AMADA WL-300A Galvo Laser Welding Workstation Operation Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact OEM 140-page PDF, 7,065,629 bytes; publisher cover and Revision Record reviewed",
          "pages": 140
        },
        "sourceUrl": "https://amadaweldtech.com/product/wl-300a-laser-welding-workstation/",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Part 990-949, Rev A, January 2024"
      }
    ],
    "notes": "These are model-specific sources for the documented WL-300A exhibit, not a model assignment for undecided original inventory."
  },
  "10-05": {
    "model": "Scientifica SliceScope Pro 1000",
    "photos": [
      {
        "title": "Scientifica SliceScope Pro 1000 with SciCam product photograph",
        "publisher": "Scientifica",
        "url": "https://scientifica.imgix.net/images/Products/SliceScope-Pro-1000/slicescope-1k-with-scicam-2025.jpg?w=1250",
        "scope": "Exact Pro 1000 mother instrument photo from its product-specific series. The pictured SciCam and accessory arrangement are not assumed to be included with the documentary room reconstruction.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "accessory-configuration-varies",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "scientifica.imgix.net",
          "sourceLabel": "Scientifica SliceScope Pro 1000 with SciCam product photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact manufacturer JPEG, 213,821 bytes; associated with official SliceScope Pro 1000 product"
        },
        "sourceUrl": "https://www.scientifica.uk.com/products/slicescope-pro-1000",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Scientifica SliceScope Pro 1000 technical-data reference",
        "publisher": "Scientifica",
        "url": "https://www.scientifica.uk.com/products/slicescope-pro-1000/technical-data",
        "scope": "The exact manufacturer technical-data and configuration page, not a full operator handbook or a transferable setup procedure.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "scientifica.uk.com",
          "sourceLabel": "Scientifica SliceScope Pro 1000 technical-data reference",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 vendor web reference, exact model and component scope checked"
        },
        "sourceUrl": "https://www.scientifica.uk.com/products/slicescope-pro-1000",
        "kind": "manufacturer-technical-reference",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "No verified full manufacturer operating handbook. The legacy indexed printed buyer’s guide is not supplied as a manual, and its direct URL returned 404."
  },
  "10-13": {
    "model": "imec Neuropixels 1.0 / 2.0 (separate assets)",
    "photos": [
      {
        "title": "Neuropixels 1.0 consortium probe photograph",
        "publisher": "Neuropixels Central",
        "url": "https://static.wixstatic.com/media/7c091b_054f37ad9d6d43b0b4cffc5944cb3ce2~mv2.jpg",
        "scope": "Consortium captions this as Neuropixels 1.0, not 2.0 or the NHP. The photo label does not independently establish the silicon-cap option or identify a serialized probe.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "cap-option-not-established",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "static.wixstatic.com",
          "sourceLabel": "Neuropixels 1.0 consortium probe photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 54,811-byte JPEG, named exact 1.0 photo referenced by consortium technology page"
        },
        "sourceUrl": "https://www.neuropixelscentral.org/neuropixels1",
        "imageOrigin": "consortium-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "imec Neuropixels 1.0 / 1.0 NHP short probe User Manual",
        "publisher": "imec",
        "url": "https://www.neuropixels.org/_files/ugd/328966_ca209d53ffb346b3bf98be39b903efa9.pdf",
        "scope": "Original support download includes production Neuropixels 1.0 and the separately named NHP short. The modeled revised station is only a synthetic standard 1.0 playback; not the 2.0, NHP long or other probes.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "1.0-model-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "neuropixels.org",
          "sourceLabel": "imec Neuropixels 1.0 / 1.0 NHP short probe User Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 3,336,792-byte official PDF after same-provider delivery redirect; exact manufacturer inclusion and cited edition verified",
          "editionEvidence": "https://www.jove.com/t/66867/the-dream-implant-lightweight-modular-cost-effective-implant-system"
        },
        "sourceUrl": "https://www.neuropixels.org/support",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "V1.0.8 as independently cited for this exact publisher PDF"
      },
      {
        "title": "Neuropixels PXI — Open Ephys acquisition software guide",
        "publisher": "Open Ephys & Contributors",
        "url": "https://open-ephys.github.io/gui-docs/User-Manual/Plugins/Neuropixels-PXI.html",
        "sourceUrl": "https://open-ephys.github.io/gui-docs/User-Manual/Plugins/Neuropixels-PXI.html",
        "scope": "Official Open Ephys GUI chapter for PXI acquisition with compatible imec Neuropixels 1.0 and 2.0 probes. This is software documentation, not an imec hardware, surgery, implantation, stimulation or fabrication manual. It describes the publisher’s workflow, not new capabilities of the Crystal Palace station.",
        "edition": "Open Ephys GUI Docs, 23 July 2026 (source 0055e94)",
        "render": "link-only",
        "kind": "acquisition-software-guide",
        "publisherRole": "software-documentation-publisher",
        "modelCoverage": "includes-model",
        "configurationCoverage": "compatible-pxi-software-workflow-only",
        "completePublication": false,
        "rights": "Open Ephys & Contributors, CC BY-SA 4.0 for this GUI documentation chapter. This license does not grant rights to the separate imec manual or to third-party material. This listing links to the original publisher.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-with-immutable-doc-source-and-license",
          "sourceHost": "open-ephys.github.io",
          "sourceLabel": "Neuropixels PXI — Open Ephys acquisition software guide",
          "checked": "2026-12-02",
          "delivery": "Publisher’s official live chapter and independently hash-verified source blob at the pinned revision.",
          "editionEvidence": "https://github.com/open-ephys/gui-docs/blob/0055e94ab8c97c85c28c0dfe96bc52ab64a50b3d/source/User-Manual/Plugins/Neuropixels-PXI.rst",
          "licenseEvidence": "https://github.com/open-ephys/gui-docs/blob/0055e94ab8c97c85c28c0dfe96bc52ab64a50b3d/LICENSE",
          "sourceBlob": "9a94d33f405c6b49ec9d33e560b5dc7a412db04c",
          "licenseBlob": "e04b480f52cbcd9b9eba476f2fde32b297c2e6f3"
        }
      }
    ],
    "notes": "No publisher licence to redistribute the original handbook was verified. Different hardware design or software licences do not transfer to this PDF or photo."
  },
  "10-16": {
    "model": "Leica VT1200 S, documented exterior only",
    "photos": [
      {
        "title": "Leica VT1200 S original front-left instrument photograph",
        "publisher": "Leica Biosystems",
        "url": "https://www.leicabiosystems.com/sites/default/files/media_product-download/2021-03/95.8539_Brochure_Vibratome_Series_EN.pdf#page=7",
        "scope": "The OEM’s product brochure distinctly labels the automated VT1200 S image on page 7, rather than the visually similar semiautomatic VT1200 on page 6.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "leicabiosystems.com",
          "sourceLabel": "Leica VT1200 S original front-left instrument photograph",
          "checked": "2026-12-02",
          "delivery": "Active manufacturer brochure PDF, original exact VT1200 S photograph labeled at page 7"
        },
        "sourceUrl": "https://www.leicabiosystems.com/us/research/vibratomes/leica-vt1200-s/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Leica VT1200 / VT1200 S Instructions for Use",
        "publisher": "Leica Biosystems",
        "url": "https://www.leicabiosystems.com/sites/default/files/media_product-download/2024-07/Leica_VT1200S_IFU_2v1O_en.pdf",
        "scope": "Complete shared OEM original publication distinguishes VT1200 from the exact automated VT1200 S, including dedicated control-panel specifications. It does not claim slicing or tissue procedures are implemented in VR.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "leicabiosystems.com",
          "sourceLabel": "Leica VT1200 / VT1200 S Instructions for Use",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 manufacturer PDF, 3,129,784 bytes; 64 pages, print revision and model-specific sections verified",
          "pages": 64
        },
        "sourceUrl": "https://www.leicabiosystems.com/us/research/vibratomes/leica-vt1200-s/",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Version 2.1, Revision O, March 2024; order no. 14 0481 80101"
      }
    ],
    "notes": "The model shows an inert exterior. Leica expressly retains copyright and restricts reproducing document text or figures."
  },
  "14-02": {
    "model": "Instron 5969",
    "photos": [
      {
        "title": "Instron 5969 manufacturer TechNotes cover photograph",
        "publisher": "Instron",
        "url": "https://www.instron.com/wp-content/uploads/2024/07/technotes-2014-year-in-review.pdf#page=1",
        "scope": "The 5969 marking is visible on Instron’s own 2014 cover photograph. This is not the similar model 5965 image shown on the shared 596x serial-number locator.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "instron.com",
          "sourceLabel": "Instron 5969 manufacturer TechNotes cover photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 8,781,773-byte OEM TechNotes PDF; exact 5969 marking on page 1 independently confirmed"
        },
        "sourceUrl": "https://www.instron.com/wp-content/uploads/2024/07/technotes-2014-year-in-review.pdf#page=1",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Instron 5960 Series Dual Column Table Frames Operator’s Guide",
        "publisher": "Instron",
        "url": "https://www.instron.com/wp-content/uploads/2024/06/5960-Dual-Column-Table-Frames-Operator-Guide.pdf",
        "scope": "The original 56-page operator book explicitly includes 5969 among four dual-column table models. Applicable basic frame provenance is not equivalent to every optional fixture, Bluehill software release or the synthetic three-point operation.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "instron.com",
          "sourceLabel": "Instron 5960 Series Dual Column Table Frames Operator’s Guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 1,182,217-byte manufacturer PDF; printed cover Revision F and model list checked; stale metadata title says Revision E",
          "pages": 56
        },
        "sourceUrl": "https://www.instron.com/wp-content/uploads/2024/06/5960-Dual-Column-Table-Frames-Operator-Guide.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "M10-16247-EN, Revision F (printed cover)"
      }
    ],
    "notes": "Use the live official WordPress PDF and printed revision. The old /-/media/ URL and family photo showing the 5965 are not substituted."
  },
  "08-02": {
    "model": "Kulicke & Soffa 4523",
    "photos": [
      {
        "title": "KTH AlbaNova installed Kulicke & Soffa 4523D photograph",
        "publisher": "KTH Royal Institute of Technology, AlbaNova NanoFabLab",
        "url": "https://www.nanophys.kth.se/nanolab/bonder/bonder.html",
        "scope": "The installed unit is labeled 4523D, the exact variant selected for the revised exhibit. This does not identify every ribbon/tooling option or imply a 4524.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nanophys.kth.se",
          "sourceLabel": "KTH AlbaNova installed Kulicke & Soffa 4523D photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 KTH facility page with labeled 4523D model and associated photos"
        },
        "sourceUrl": "https://www.nanophys.kth.se/nanolab/bonder/bonder.html",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "K&S 4500 Digital Series Manual Wire Bonders Operations and Maintenance Manual — manufacturer access portal",
        "publisher": "Kulicke & Soffa",
        "url": "https://www.kns.com/software/",
        "scope": "Manufacturer technical publications access portal. The March 2002 manual includes Model 4523D and other separately identified variants. Specific manual availability via the portal is unverified; no licensed reading copy is available here.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Licensed reading copy unavailable. Manufacturer access portal only; copying, embedding or redistribution is not authorized.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "www.kns.com",
          "sourceLabel": "K&S 4500 Digital Series Manual Wire Bonders Operations and Maintenance Manual — manufacturer access portal",
          "checked": "2026-12-28",
          "delivery": "Manufacturer technical publications access portal; specific manual availability and redistribution permission not verified"
        },
        "sourceUrl": "https://www.kns.com/software/",
        "kind": "manufacturer-guide-resource",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "P/N 94500-000D-000-01, ver03/02",
        "custodian": "Kulicke & Soffa technical publications portal"
      }
    ],
    "notes": "Variant 4523D is explicit for the revised model and KTH unit; the register family string remains unchanged."
  },
  "08-03": {
    "model": "F&S Bondtec 56i",
    "photos": [
      {
        "title": "F&S BONDTEC 5630i exact manufacturer system photograph",
        "publisher": "F&S BONDTEC Semiconductor GmbH",
        "url": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2022/06/DataSheet_5630i_EN_02.pdf#page=1",
        "scope": "Exact 5630i thin-wire head/system chosen for the revised station. It is not a generic image of all 56xxi bondheads.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "revised-5630i-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "epfl.ch",
          "sourceLabel": "F&S BONDTEC 5630i exact manufacturer system photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 two-page OEM system leaflet from EPFL, 475,778 bytes; 5630i named on page 1"
        },
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2022/06/DataSheet_5630i_EN_02.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "F&S BONDTEC Series 56XXi BONDSTAR user manual",
        "publisher": "F&S BONDTEC Semiconductor GmbH",
        "url": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2022/06/56xxi_manual_en.pdf",
        "scope": "Complete shared original includes specific 5630i head documentation rather than implying every 56xxi head is interchangeable. The authors identify separate local options.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "epfl.ch",
          "sourceLabel": "F&S BONDTEC Series 56XXi BONDSTAR user manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 original 57-page manufacturer PDF, 2,763,510 bytes; cover and section 4.4.2 exact 5630i checked",
          "pages": 57
        },
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2022/06/56xxi_manual_en.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "© 2020 edition",
        "custodian": "EPFL CMi"
      },
      {
        "title": "EPFL F&S Bondtec 5630i Wire Bonder User Manual",
        "publisher": "EPFL Center of MicroNanoTechnology (CMi)",
        "url": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2025/11/Manual.pdf",
        "scope": "The facility-authored guide and photos apply to EPFL’s exact 5630i, not the complete manufacturer volume or the virtual teaching exercise.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "epfl.ch",
          "sourceLabel": "EPFL F&S Bondtec 5630i Wire Bonder User Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 six-page EPFL facility PDF, 1,984,685 bytes, printed date and exact model",
          "pages": 6
        },
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2025/11/Manual.pdf",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false,
        "edition": "Version 2025-11-10"
      }
    ],
    "notes": "Official shared 56XXi handbook and exact 5630i facility guide are separate genuine publications."
  },
  "08-07": {
    "model": "EVG 810",
    "photos": [
      {
        "title": "EPFL CMi installed EVG 810LT plasma activation equipment photograph",
        "publisher": "EPFL Center of MicroNanoTechnology (CMi)",
        "url": "https://www.epfl.ch/research/facilities/cmi/equipment/packaging-miscellaneous/",
        "scope": "The installed cabinet is the 810LT reference adopted for the revised model, not an unspecified non-LT variant or another EVG bonding tool.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "810LT-reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "epfl.ch",
          "sourceLabel": "EPFL CMi installed EVG 810LT plasma activation equipment photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 facility page with labeled EVG 810LT installed instrument photo; guide separately captions same tool"
        },
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/equipment/packaging-miscellaneous/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "EPFL EVG 810 Plasma Activation User Manual, 810LT installation",
        "publisher": "EPFL Center of MicroNanoTechnology (CMi)",
        "url": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2024/08/EVG810_manual_2024.pdf",
        "scope": "The short institutional guide bears “EVG 810” in its title but identifies its machine as EVG 810LT in the body. This is not an EV Group-issued manual for all 810 configurations.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "810LT-reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "epfl.ch",
          "sourceLabel": "EPFL EVG 810 Plasma Activation User Manual, 810LT installation",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 642,741-byte three-page facility PDF, inside cover date and LT model checked",
          "pages": 3
        },
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/equipment/packaging-miscellaneous/",
        "kind": "facility-sop",
        "publisherRole": "facility",
        "completePublication": false,
        "edition": "Version 2026-06-18"
      }
    ],
    "notes": "The document’s publication date comes from the guide itself, not the legacy 2024 filename."
  },
  "10-11": {
    "model": "MaxWell Biosystems MaxOne",
    "photos": [
      {
        "title": "MaxWell Biosystems original MaxOne product images",
        "publisher": "MaxWell Biosystems AG",
        "url": "https://www.venturekick.ch/demandit/files/M_BB941CC4DCEF687AD98/dms/File/Brochure_MaxOne_Portrait.pdf#page=1",
        "scope": "The original MaxOne product brochure clearly labels the instrument on the front. It does not certify a specific sensor replacement, PSM well, or exact recording-unit accessory stack.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "original-platform-exterior",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "venturekick.ch",
          "sourceLabel": "MaxWell Biosystems original MaxOne product images",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 773,832-byte rights-holder brochure via its Swiss launch-program archive; named MaxOne product image on page 1"
        },
        "sourceUrl": "https://www.mxwbio.com/products/maxone",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "MaxWell MaxOne Guide publication page",
        "publisher": "MaxWell Biosystems AG",
        "url": "https://www.mxwbio.com/resources/maxone-guide",
        "scope": "The manufacturer’s genuine MaxOne guide listing links to its file-share delivery. The edition is published by MaxWell; the resolved viewer is HTML, not an independently verified direct downloadable PDF.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "mxwbio.com",
          "sourceLabel": "MaxWell MaxOne Guide publication page",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 official release page and HTTP 200 HTML share redirect; actual complete PDF and pagination not independently confirmed"
        },
        "sourceUrl": "https://www.mxwbio.com/resources/maxone-guide",
        "kind": "manufacturer-guide-resource",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "Version 2.1, 2025-05-14"
      }
    ],
    "notes": "Original official guide release is linked in its own publisher workflow. No full local copy, source PDF verification, or reuse rights are claimed."
  },
  "10-12": {
    "model": "MaxWell Biosystems MaxTwo / six-well visual reference",
    "photos": [
      {
        "title": "MaxTwo with an installed six-well plate photograph",
        "publisher": "IMsystem Co., Ltd. (MaxWell product distributor)",
        "url": "https://imsystem.kr/images/maxtwo_poster.jpg",
        "scope": "The distributor explicitly identifies the pictured MaxTwo with its six-well plate loaded; the 24-well system image on the manufacturer front page is not used.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "six-well-reference",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "imsystem.kr",
          "sourceLabel": "MaxTwo with an installed six-well plate photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 product source page; direct JPEG opened and is explicitly captioned MaxTwo with a 6-well plate loaded"
        },
        "sourceUrl": "https://imsystem.kr/products",
        "imageOrigin": "distributor-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "MaxWell MaxTwo Guide publication page",
        "publisher": "MaxWell Biosystems AG",
        "url": "https://www.mxwbio.com/resources/maxtwo-guide",
        "scope": "The official MaxTwo guide release uses a publisher-hosted file-share folder, not an exposed verified PDF. It is a system guide, not a six-well-only publication or reproduction grant.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "mxwbio.com",
          "sourceLabel": "MaxWell MaxTwo Guide publication page",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 official release page; share resolved to HTTP 200 HTML with public title “201 - MaxTwo Guide”; direct book bytes/pagination unverified"
        },
        "sourceUrl": "https://www.mxwbio.com/resources/maxtwo-guide",
        "kind": "manufacturer-guide-resource",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "Version 2.2, 2025-04-14"
      }
    ],
    "notes": "Distinct original 6-well photograph and genuine official guide landing. A family brochure table independently distinguishes 6 and 24 wells."
  },
  "10-15": {
    "model": "A-M Systems Model 2100 / de-energized visual reference",
    "photos": [
      {
        "title": "A-M Systems exact Model 2100 front-panel photograph",
        "publisher": "A-M Systems",
        "url": "https://www.a-msystems.com/images/instruments/2100-large.jpg",
        "scope": "Original manufacturer photograph of the specific Model 2100 front. It does not depict virtual function or authorize connecting a specimen or person.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "front-chassis-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "a-msystems.com",
          "sourceLabel": "A-M Systems exact Model 2100 front-panel photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual exact manufacturer JPEG, 76,614 bytes"
        },
        "sourceUrl": "https://www.a-msystems.com/images/instruments/2100-large.jpg",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "A-M Systems Isolated Pulse Stimulator Model 2100 Instruction Manual",
        "publisher": "A-M Systems",
        "url": "https://www.a-msystems.com/pub/manuals/2100manual.pdf",
        "scope": "Original manufacturer operating publication titled for this exact model, not a manual for another A-M series. Only the de-energized exterior is modeled in this exhibit.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "a-msystems.com",
          "sourceLabel": "A-M Systems Isolated Pulse Stimulator Model 2100 Instruction Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 2,710,551-byte manufacturer PDF, 23 pages; inside title/version and contents checked",
          "pages": 23
        },
        "sourceUrl": "https://www.a-msystems.com/pub/manuals/2100manual.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Version 14.0"
      }
    ],
    "notes": "Source links are provenance for a sealed research instrument, not operating instructions from the virtual lab or evidence of safe stimulation."
  },
  "11-07": {
    "model": "Thorlabs M470F1 + LEDD1B (closed exterior reference)",
    "photos": [
      {
        "title": "Thorlabs LEDD1B exact driver rear image",
        "publisher": "Thorlabs",
        "url": "https://media.thorlabs.com/contentassets/b2599ad083b24778a8f9452bb452b0f9/led_driver_a2-600.jpg",
        "scope": "Manufacturer rear reference for the exact LEDD1B driver component. No exact M470F1 emitter photo verified; the related M430F1 sibling photo is not substituted.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "LEDD1B-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "media.thorlabs.com",
          "sourceLabel": "Thorlabs LEDD1B exact driver rear image",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 manufacturer JPEG, 44,589 bytes; exact driver component, not pair or emitter"
        },
        "sourceUrl": "https://media.thorlabs.com/contentassets/b2599ad083b24778a8f9452bb452b0f9/led_driver_a2-600.jpg",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Thorlabs T-Cube LED Driver LEDD1B Operation Manual",
        "publisher": "Thorlabs",
        "url": "https://static6.arrow.com/aropdfconversion/4bef9890c6bbb1319b6c2d87e6d20968bda47a18/_sd.pdf",
        "scope": "Original exact LEDD1B component book, independently authenticated under the 2023 printed cover. Does not include a standalone original M470F1 operator manual or validate any cross-component power/application.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "LEDD1B-only",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "static6.arrow.com",
          "sourceLabel": "Thorlabs T-Cube LED Driver LEDD1B Operation Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual octet-stream delivery 7,938,671 bytes plus indexed OEM printed title and cover; no reuse grant"
        },
        "sourceUrl": "https://static6.arrow.com/aropdfconversion/4bef9890c6bbb1319b6c2d87e6d20968bda47a18/_sd.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "2023 copyright edition",
        "custodian": "Arrow Electronics manufacturer documentation portal"
      },
      {
        "title": "Thorlabs MxxxF1 Series Operation Manual: M470F1 model entry",
        "publisher": "Thorlabs",
        "url": "https://www.manualslib.com/manual/1896481/Thorlabs-M-F1-Series.html?page=10",
        "scope": "Model entry from Thorlabs’ original fiber-coupled LED family manual, opening the exact printed M470F1 entry in a third-party HTML reader. The separate drawing applies to the MxxxF1 family. Not an emitter-only handbook, a locally hosted PDF, a photograph, or validation of the driver/emitter pair.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "M470F1-emitter-model-entry-only",
        "rights": "Link only. The original is copyrighted by Thorlabs. No permission to copy, cache, embed, extract or redistribute from this third-party source was established.",
        "sourceAudit": {
          "method": "reviewed-printed-primary-manufacturer-publication-in-third-party-HTML-reader",
          "sourceHost": "manualslib.com",
          "sourceLabel": "Thorlabs MxxxF1 Series Operation Manual: M470F1 model entry",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 text/html for the opening reader and model, edition and drawing views. The visible reader lists 28 pages; no PDF bytes or unviewed pages were copied or authenticated as a standalone download.",
          "editionEvidence": "https://www.manualslib.com/manual/1896481/Thorlabs-M-F1-Series.html?page=2",
          "exactModelEvidence": "https://www.manualslib.com/manual/1896481/Thorlabs-M-F1-Series.html?page=10",
          "drawingEvidence": "https://www.manualslib.com/manual/1896481/Thorlabs-M-F1-Series.html?page=24",
          "visibleReaderPageCount": 28,
          "modelReaderPage": 10,
          "modelPrintedPage": 8,
          "drawingReaderPage": 24,
          "drawingPrintedPage": 22
        },
        "sourceUrl": "https://www.manualslib.com/manual/1896481/Thorlabs-M-F1-Series.html",
        "kind": "operator-manual-part",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "Version 1.3, 22 May 2012",
        "custodian": "ManualsLib third-party HTML reader; distribution authority and downloadable PDF authenticity not established"
      }
    ],
    "notes": "M470F1-specific archival .pdf endpoint returned HTML instead of the PDF; no exact emitter file or sibling image substituted."
  },
  "13-01": {
    "model": "ZEISS Gemini 560",
    "photos": [
      {
        "title": "ZEISS Gemini 560 field-emission scanning electron microscope at NIST NanoFab",
        "publisher": "National Institute of Standards and Technology (NIST)",
        "url": "https://www.nist.gov/image/zeiss-gemini-560-field-emission-scanning-electron-microscope",
        "scope": "Exact identified model of the installed Gemini 560 at NIST NanoFab. The photograph shows a different physical installation and enclosure arrangement than the Stuttgart reference for the revised exterior; not a representation of the same accessories/configuration or the model itself.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-installation",
        "rights": "NIST allows copying/distribution of unmarked web material with appropriate credit requested. This exact agency-credited photo is still link-only in the dossier; no agency endorsement implied.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nist.gov",
          "sourceLabel": "ZEISS Gemini 560 field-emission scanning electron microscope at NIST NanoFab",
          "checked": "2026-12-02",
          "delivery": "Individual NIST image record and facility page both explicitly credit NIST; original PNG HTTP 200, 319,684 bytes",
          "exactModelEvidence": "https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-zeiss-gemini-560-field-emission-scanning-electron",
          "originalUrl": "https://www.nist.gov/sites/default/files/images/2024/04/22/gemini560.png",
          "generalRightsNotice": "https://www.nist.gov/copyrights-disclaimers"
        },
        "sourceUrl": "https://www.nist.gov/image/zeiss-gemini-560-field-emission-scanning-electron-microscope",
        "imageOrigin": "facility-photograph",
        "credit": "Photo: NIST"
      },
      {
        "title": "University of Stuttgart installed ZEISS Gemini 560",
        "publisher": "Center for Applied Quantum Technology, University of Stuttgart",
        "url": "https://www.zaquant.uni-stuttgart.de/news-events/Zeiss-Gemini-560-ultrahigh-resolution-SEM-moved-to-the-ZAQuant/",
        "scope": "Same exact Gemini 560 model; Stuttgart facility installation is the enclosure reference selected for the revised exhibit. Its local options are not implied for the separately installed NIST unit.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "revised-reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "zaquant.uni-stuttgart.de",
          "sourceLabel": "University of Stuttgart installed ZEISS Gemini 560",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact University of Stuttgart instrument news/photo record"
        },
        "sourceUrl": "https://www.zaquant.uni-stuttgart.de/news-events/Zeiss-Gemini-560-ultrahigh-resolution-SEM-moved-to-the-ZAQuant/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [],
    "notes": "Manufacturer original exact operating publication not verified. Current type/technical information and institutional photos are not a handbook. Rights of the Stuttgart photo are not transferred by the separate NIST record."
  },
  "13-02": {
    "model": "ZEISS Crossbeam 550",
    "photos": [
      {
        "title": "EPFL CMi exact installed ZEISS Crossbeam 550 front photograph",
        "publisher": "EPFL Center of MicroNanoTechnology (CMi)",
        "url": "https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2023/01/Cover_System_preview.jpg",
        "scope": "The associated facility page identifies the Crossbeam 550, not the 550L. It is the named EPFL CMi installation and does not prove individual detector options.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "epfl.ch",
          "sourceLabel": "EPFL CMi exact installed ZEISS Crossbeam 550 front photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 153,051-byte JPEG and labeled institutional Crossbeam 550 page"
        },
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/equipment/metrology/zeiss-sem-crossbeam-550/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "EPFL CMi ZEISS SEM Crossbeam 550 facility web guide",
        "publisher": "EPFL Center of MicroNanoTechnology (CMi)",
        "url": "https://www.epfl.ch/research/facilities/cmi/equipment/metrology/zeiss-sem-crossbeam-550/",
        "scope": "Exact institution-authored operating/reference page for CMi’s 550 with its control-panel photographs. It is not the ZEISS original 550/550L volume.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "epfl.ch",
          "sourceLabel": "EPFL CMi ZEISS SEM Crossbeam 550 facility web guide",
          "checked": "2026-12-02",
          "delivery": "Live institution-authored exact 550 website; contents and image association verified"
        },
        "sourceUrl": "https://www.epfl.ch/research/facilities/cmi/equipment/metrology/zeiss-sem-crossbeam-550/",
        "kind": "facility-web-guide",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "Candidate official original 550/550L PDF URL returned live 404. No unverified copy or implied OEM volume."
  },
  "14-03": {
    "model": "TA Instruments Discovery HR-2, 40 mm parallel plate / Peltier",
    "photos": [
      {
        "title": "Notre Dame installed TA Instruments HR-2 Discovery Hybrid Rheometer",
        "publisher": "University of Notre Dame Materials Characterization Facility",
        "url": "https://mcf.nd.edu/capabilities-instruments/rheometry-dmta-tribology/hybrid-rheometer/",
        "scope": "Exact named HR-2 from the original DHR generation, not the current HR 20. The pictured fixture does not independently establish the 40 mm / Peltier configuration of the revised exhibit.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "mcf.nd.edu",
          "sourceLabel": "Notre Dame installed TA Instruments HR-2 Discovery Hybrid Rheometer",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 facility tool page and named HR-2 associated photograph"
        },
        "sourceUrl": "https://mcf.nd.edu/capabilities-instruments/rheometry-dmta-tribology/hybrid-rheometer/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "TA Instruments Discovery Hybrid Rheometer Accessories reference",
        "publisher": "TA Instruments",
        "url": "https://www.tainstruments.com/pdf/BROCH-DHR%20Accessories-2014-EN.pdf#page=6",
        "scope": "Original accessories catalog includes Standard Peltier plate illustrations and compatibility reference. It is a separate publication from any original HR-2 operator book.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "accessory-reference",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tainstruments.com",
          "sourceLabel": "TA Instruments Discovery Hybrid Rheometer Accessories reference",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 3,607,774-byte 51-page OEM PDF; relevant Peltier pages and overall title checked",
          "pages": 51
        },
        "sourceUrl": "https://www.tainstruments.com/pdf/BROCH-DHR%20Accessories-2014-EN.pdf#page=6",
        "kind": "manufacturer-accessory-catalog",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Do not substitute an indexed rights-unclear older operator copy or the newer HR X0 getting-started publication. Current useful OEM accessories catalog is not an operator handbook."
  },
  "15-12": {
    "model": "Tucker-Davis RZ6-A-P1 + RA4PA Medusa (exterior)",
    "photos": [
      {
        "title": "TDT RZ6 manufacturer front-left chassis photograph",
        "publisher": "Tucker-Davis Technologies",
        "url": "https://www.tdt.com/wp-content/uploads/2019/04/RZ6_Front_Left.png",
        "scope": "Original RZ6 family exterior. This angle does not independently verify the P1 internal/optical-port option.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "RZ6-front-chassis-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tdt.com",
          "sourceLabel": "TDT RZ6 manufacturer front-left chassis photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 444,530-byte official PNG and independent exact option distinction in hardware chapter"
        },
        "sourceUrl": "https://www.tdt.com/docs/hardware/rz6-multi-i-o-processor/",
        "imageOrigin": "manufacturer-photograph"
      },
      {
        "title": "TDT RA4PA Medusa original front photograph",
        "publisher": "Tucker-Davis Technologies",
        "url": "https://www.tdt.com/wp-content/uploads/2019/04/RA4PA-front.png",
        "scope": "Exact RA4PA component exterior, not the related RA16PA or Medusa4Z.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "RA4PA-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tdt.com",
          "sourceLabel": "TDT RA4PA Medusa original front photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 760,227-byte original manufacturer PNG and exact hardware component chapter"
        },
        "sourceUrl": "https://www.tdt.com/docs/hardware/ra16pa-ra4pa-medusa-preamps/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "TDT RZ5/RZ5D/RZ5P/RZ6/RZ10(x) Processor Operator’s Manual",
        "publisher": "Tucker-Davis Technologies",
        "url": "https://www.tdt.com/files/manuals/RZ5_RZ6_Operator%27s_Manual.pdf",
        "scope": "Original shared three-family operator/power and safety manual includes RZ6; exact RZ6-A-P1 option and RA4PA-specific documentation are treated separately.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tdt.com",
          "sourceLabel": "TDT RZ5/RZ5D/RZ5P/RZ6/RZ10(x) Processor Operator’s Manual",
          "checked": "2026-12-02",
          "delivery": "Actual OEM 9-page PDF opened from manufacturer documentation; original designated Operator’s Manual and terms checked",
          "pages": 9
        },
        "sourceUrl": "https://www.tdt.com/docs/hardware/rz6-multi-i-o-processor/",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Copyright 2010–2020"
      },
      {
        "title": "TDT RZ6 Multi I/O Processor hardware reference chapter",
        "publisher": "Tucker-Davis Technologies",
        "url": "https://www.tdt.com/docs/hardware/rz6-multi-i-o-processor/",
        "scope": "Official chapter distinguishes RZ6-A from RZ6-A-P1 and discusses interface variants, not a separate complete operator book.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-SKU-mentioned",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tdt.com",
          "sourceLabel": "TDT RZ6 Multi I/O Processor hardware reference chapter",
          "checked": "2026-12-02",
          "delivery": "Live manufacturer hardware web reference including explicit RZ6-A-P1 model"
        },
        "sourceUrl": "https://www.tdt.com/docs/hardware/rz6-multi-i-o-processor/",
        "kind": "manufacturer-hardware-reference",
        "publisherRole": "manufacturer",
        "completePublication": false
      },
      {
        "title": "TDT RA16PA/RA4PA Medusa preamplifiers hardware reference",
        "publisher": "Tucker-Davis Technologies",
        "url": "https://www.tdt.com/docs/hardware/ra16pa-ra4pa-medusa-preamps/",
        "scope": "Official manufacturer web chapter names the exact RA4PA independently of RA16PA, not a complete system operator book.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "RA4PA-in-shared-chapter",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tdt.com",
          "sourceLabel": "TDT RA16PA/RA4PA Medusa preamplifiers hardware reference",
          "checked": "2026-12-02",
          "delivery": "Live original manufacturer web chapter, RA4PA model and variant distinguished"
        },
        "sourceUrl": "https://www.tdt.com/docs/hardware/ra16pa-ra4pa-medusa-preamps/",
        "kind": "manufacturer-hardware-reference",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Original operator book, exact component and option references independently labeled. Two closed research cases only; no stimulator/amplifier or live connections."
  },
  "16-05": {
    "model": "Tuttnauer 3870EA (candidate)",
    "photos": [
      {
        "title": "Tuttnauer 3870EA automatic sterilizer original brochure photographs",
        "publisher": "Tuttnauer",
        "url": "https://tuttnauer.com/sites/default/files/2021-05/tuttnauer_3870flyer.pdf#page=2",
        "scope": "Page 2 specifically names the automatic 3870EA, separately from the 3870M manual machine on page 1. It does not demonstrate sterilization or confirm another suffix.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-3870EA-reference",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tuttnauer.com",
          "sourceLabel": "Tuttnauer 3870EA automatic sterilizer original brochure photographs",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 original two-page manufacturer brochure, 1,326,986 bytes; actual named 3870EA photo on p.2"
        },
        "sourceUrl": "https://tuttnauer.com/sites/default/files/2021-05/tuttnauer_3870flyer.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Tuttnauer Electronic Tabletop Autoclaves Operation & Maintenance Manual, 3870 EA included",
        "publisher": "Tuttnauer",
        "url": "https://tuttnauer.com/sites/default/files/2021-10/3870-E_Operators_Manual_Rev_-N.pdf",
        "scope": "Original manufacturer shared E/EK/EA/EKA publication explicitly includes 3870 and EA, not the unrelated ValueKlave or a claimed 3870EA-D edition. This is reference only; no process or pressure in the exhibit.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tuttnauer.com",
          "sourceLabel": "Tuttnauer Electronic Tabletop Autoclaves Operation & Maintenance Manual, 3870 EA included",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 58-page 2,487,155-byte original manufacturer PDF; cover separates 3870 and EA. Current manual-index link was observed redirecting to a different ValueKlave book.",
          "pages": 58
        },
        "sourceUrl": "https://tuttnauer.com/sites/default/files/2021-10/3870-E_Operators_Manual_Rev_-N.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Rev. N as labeled by the manufacturer file (printed issue date unverified)"
      }
    ],
    "notes": "The live direct original was verified instead of copying a similarly named handbook or following the current misrouted operating-index entry."
  },
  "04-03": {
    "model": "Oxford PlasmaPro 100 Cobra 300",
    "photos": [
      {
        "title": "UC San Diego Nano3 installed Oxford PlasmaPro 100 Cobra 300",
        "publisher": "UC San Diego Nanofabrication Cleanroom",
        "url": "https://nanofab.ucsd.edu/wp-content/uploads/2025/07/Cobra-300-768x564.png",
        "scope": "The facility names the photographed cabinet the Cobra 300, unlike listings without the 300 designation or the metal etcher variant.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nanofab.ucsd.edu",
          "sourceLabel": "UC San Diego Nano3 installed Oxford PlasmaPro 100 Cobra 300",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 382,335-byte PNG from exact Oxford PlasmaPro 100 Cobra 300 section"
        },
        "sourceUrl": "https://nanofab.ucsd.edu/facilities/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Oxford PlasmaPro 100 Cobra Operator Manual — archival Part 1 of 3",
        "publisher": "Oxford Instruments Plasma Technology",
        "url": "https://cns1.rc.fas.harvard.edu/facilities/docs/Oxford_Operation_Manual_220275_Part1.pdf",
        "scope": "One segment of the same genuine three-part Oxford operator volume, work order 94-220275. All three parts together form the published operator core; the separate facility-interface, service, system-diagram and supplier volumes are not included. Exact Cobra 300 options at UC San Diego are not validated by this Harvard manual.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "different-installation",
        "rights": "Link only. Publisher copyright remains in force; public availability is not a reuse grant.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cns1.rc.fas.harvard.edu",
          "sourceLabel": "Oxford PlasmaPro 100 Cobra Operator Manual — archival Part 1 of 3",
          "checked": "2026-12-02",
          "delivery": "Actual HTTP 200 PDF. Shared print ID, revision, ordered parts, and identified source work order independently checked.",
          "pages": 66,
          "bytes": 5233990,
          "publicationSet": "PP100-Cob-Op-EN-issue-01-order-94-220275",
          "part": 1,
          "partCount": 3,
          "setPages": 166
        },
        "sourceUrl": "https://cns1.rc.fas.harvard.edu/docs/facilities/docs/",
        "kind": "operator-manual-part",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "PP100-Cob-Op-EN, Issue 01, September 2016",
        "custodian": "Harvard University Center for Nanoscale Systems"
      },
      {
        "title": "Oxford PlasmaPro 100 Cobra Operator Manual — archival Part 2 of 3",
        "publisher": "Oxford Instruments Plasma Technology",
        "url": "https://cns1.rc.fas.harvard.edu/facilities/docs/Oxford_Operation_Manual_220275_Part2.pdf",
        "scope": "One segment of the same genuine three-part Oxford operator volume, work order 94-220275. All three parts together form the published operator core; the separate facility-interface, service, system-diagram and supplier volumes are not included. Exact Cobra 300 options at UC San Diego are not validated by this Harvard manual.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "different-installation",
        "rights": "Link only. Publisher copyright remains in force; public availability is not a reuse grant.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cns1.rc.fas.harvard.edu",
          "sourceLabel": "Oxford PlasmaPro 100 Cobra Operator Manual — archival Part 2 of 3",
          "checked": "2026-12-02",
          "delivery": "Actual HTTP 200 PDF. Shared print ID, revision, ordered parts, and identified source work order independently checked.",
          "pages": 46,
          "bytes": 5090196,
          "publicationSet": "PP100-Cob-Op-EN-issue-01-order-94-220275",
          "part": 2,
          "partCount": 3,
          "setPages": 166
        },
        "sourceUrl": "https://cns1.rc.fas.harvard.edu/docs/facilities/docs/",
        "kind": "operator-manual-part",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "PP100-Cob-Op-EN, Issue 01, September 2016",
        "custodian": "Harvard University Center for Nanoscale Systems"
      },
      {
        "title": "Oxford PlasmaPro 100 Cobra Operator Manual — archival Part 3 of 3",
        "publisher": "Oxford Instruments Plasma Technology",
        "url": "https://cns1.rc.fas.harvard.edu/facilities/docs/Oxford_Operation_Manual_220275_Part3.pdf",
        "scope": "One segment of the same genuine three-part Oxford operator volume, work order 94-220275. All three parts together form the published operator core; the separate facility-interface, service, system-diagram and supplier volumes are not included. Exact Cobra 300 options at UC San Diego are not validated by this Harvard manual.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "different-installation",
        "rights": "Link only. Publisher copyright remains in force; public availability is not a reuse grant.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cns1.rc.fas.harvard.edu",
          "sourceLabel": "Oxford PlasmaPro 100 Cobra Operator Manual — archival Part 3 of 3",
          "checked": "2026-12-02",
          "delivery": "Actual HTTP 200 PDF. Shared print ID, revision, ordered parts, and identified source work order independently checked.",
          "pages": 54,
          "bytes": 2754978,
          "publicationSet": "PP100-Cob-Op-EN-issue-01-order-94-220275",
          "part": 3,
          "partCount": 3,
          "setPages": 166
        },
        "sourceUrl": "https://cns1.rc.fas.harvard.edu/docs/facilities/docs/",
        "kind": "operator-manual-part",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "PP100-Cob-Op-EN, Issue 01, September 2016",
        "custodian": "Harvard University Center for Nanoscale Systems"
      }
    ],
    "notes": "The 166-page original operator core is distributed by its institution as three PDFs. The document’s Harvard work order does not certify the installed UC San Diego 300 variant. No reuse permission, no other volumes or operating functionality claimed."
  },
  "04-04": {
    "model": "Intlvac Nanoquest",
    "photos": [
      {
        "title": "Intlvac Nanoquest I direct-load cabinet in original manufacturer brochure",
        "publisher": "Intlvac Thin Film",
        "url": "https://intlvac.com/Portals/0/Resources-Download/Nanoquest_I_2018.pdf?ver=2018-04-26-150333-020#page=2",
        "scope": "Original pictured Nanoquest I direct-load enclosure matches the documented revised configuration. The optional I-LL load-lock cabinet and independently outfitted academic units are separate.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "original-direct-load-reference",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "intlvac.com",
          "sourceLabel": "Intlvac Nanoquest I direct-load cabinet in original manufacturer brochure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 four-page 817,518-byte original OEM PDF; named model and I-LL separation checked"
        },
        "sourceUrl": "https://intlvac.com/Portals/0/Resources-Download/Nanoquest_I_2018.pdf?ver=2018-04-26-150333-020",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Intlvac Nanoquest I original manufacturer brochure",
        "publisher": "Intlvac Thin Film",
        "url": "https://intlvac.com/Portals/0/Resources-Download/Nanoquest_I_2018.pdf?ver=2018-04-26-150333-020",
        "scope": "Manufacturer technical overview of Nanoquest I and optional Nanoquest I-LL, not an original operating manual.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "intlvac.com",
          "sourceLabel": "Intlvac Nanoquest I original manufacturer brochure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual four-page OEM PDF; cover model and separately labeled load-lock option checked",
          "pages": 4
        },
        "sourceUrl": "https://intlvac.com/Portals/0/Resources-Download/Nanoquest_I_2018.pdf?ver=2018-04-26-150333-020",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "A separate University of Nebraska Nanoquest-I installation independently confirms the line. This dossier does not substitute that installation or claim delivery of an operator book."
  },
  "04-05": {
    "model": "Diener Nano Parallel Plate",
    "photos": [
      {
        "title": "Diener Nano equipment variants, tabletop cabinet at right",
        "publisher": "Diener electronic GmbH & Co. KG",
        "url": "https://www.plasma.com/fileadmin/user_upload/Produkte/Niederdruck-Plasmaanlagen/Plasmasystems_Nano_1500x1500px.png",
        "scope": "The right-hand unit is the tabletop Nano exterior reference; the image also shows a different cabinet form. The parallel-plate inside configuration is not established from this exterior photograph.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "tabletop-cabinet-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "plasma.com",
          "sourceLabel": "Diener Nano equipment variants, tabletop cabinet at right",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual manufacturer 1,697,524-byte PNG; destination and linked Nano family checked"
        },
        "sourceUrl": "https://www.plasma.com/en/downloads/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Diener Plasmasystem Nano manufacturer datasheet",
        "publisher": "Diener electronic GmbH & Co. KG",
        "url": "https://www.plasma.com/fileadmin/user_upload/Downloads/Niederdruckplasma/Plasmasystem_Nano.pdf",
        "scope": "Model-specific datasheet for the common low-pressure Nano platform. Published configurations and options are not equivalent to the exact tabletop parallel-plate module or a complete users manual.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "plasma.com",
          "sourceLabel": "Diener Plasmasystem Nano manufacturer datasheet",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 156,906-byte actual PDF; exact OEM entry and combined German/English edition size checked"
        },
        "sourceUrl": "https://www.plasma.com/fr/telechargements/",
        "kind": "manufacturer-datasheet",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "13 October 2026 manufacturer download listing"
      }
    ],
    "notes": "Manufacturer listing gives a download date, not an independently confirmed internal print revision. No full operator manual verified."
  },
  "04-09": {
    "model": "G&P POLI-500 AC (closed exterior)",
    "photos": [
      {
        "title": "G&P POLI-500 original presentation cabinet photographs",
        "publisher": "G&P Technology",
        "url": "https://s3-alliance.com/wp-content/uploads/2017/04/POLI-500-n-POLI-762_Introduction-short120528.pdf#page=2",
        "scope": "Reference pictures in G&P’s POLI-500 overview. They support the cabinet family used for the sealed AC exhibit; the visible board does not authenticate every AC accessory or a specific installed serial.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "POLI-500-exterior-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "s3-alliance.com",
          "sourceLabel": "G&P POLI-500 original presentation cabinet photographs",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 1,353,401-byte OEM presentation in distributor archive; POLI-500 page 2 distinct from POLI-762 page 3"
        },
        "sourceUrl": "https://s3-alliance.com/wp-content/uploads/2017/04/POLI-500-n-POLI-762_Introduction-short120528.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "G&P POLI-500 and POLI-762 quick introduction",
        "publisher": "G&P Technology",
        "url": "https://s3-alliance.com/wp-content/uploads/2017/04/POLI-500-n-POLI-762_Introduction-short120528.pdf",
        "scope": "Original public manufacturer presentation separating the POLI-500 from POLI-762. It is a hardware family introduction, not a handbook or evidence of every individual AC configuration.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "s3-alliance.com",
          "sourceLabel": "G&P POLI-500 and POLI-762 quick introduction",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 15-page OEM PDF; separate model heading and cover source checked",
          "pages": 15
        },
        "sourceUrl": "https://s3-alliance.com/wp-content/uploads/2017/04/POLI-500-n-POLI-762_Introduction-short120528.pdf",
        "kind": "manufacturer-technical-overview",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "S3 Alliance distributor publications"
      }
    ],
    "notes": "The Purdue local POLI-500 reference corroborates family dimensions, not an exact full AC OEM operator guide; none is claimed."
  },
  "04-11": {
    "model": "Minitech-GX Micromill",
    "photos": [
      {
        "title": "Minitech GX floor-standing enclosure manufacturer photograph",
        "publisher": "Minitech Machinery Corporation",
        "url": "https://www.minitech.com/uploads/1/1/8/9/118944421/full-enclosure-gx-b_orig.jpg",
        "scope": "Original enclosed GX chassis reference. Do not treat it as evidence that any optional visible turntable, spindle, or fifth axis is the register’s actual installed configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "pictured-enclosure-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "minitech.com",
          "sourceLabel": "Minitech GX floor-standing enclosure manufacturer photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 77,481-byte official vendor JPEG; matching GX cabinet photo record"
        },
        "sourceUrl": "https://www.minitech.com/machine-enclosures.html",
        "imageOrigin": "manufacturer-photograph"
      },
      {
        "title": "Mini-Mill/GX open-frame photograph by Gmninja97",
        "publisher": "Gmninja97",
        "url": "https://commons.wikimedia.org/wiki/File:Image_of_the_Mini-Mill_GX_created_by_Minitech_Machinery_Corporation.jpg",
        "scope": "A separate photograph of the named GX base machine without the full guarding/enclosure. It is not the exact revised sealed display or a manufacturer warranty or digital render.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "different-open-frame-configuration",
        "rights": "Link only in this dossier. Uploader records own work and grants CC BY-SA 3.0; future copying would require appropriate credit, license link, identification of modifications, and share-alike for adaptations.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "commons.wikimedia.org",
          "sourceLabel": "Mini-Mill/GX open-frame photograph by Gmninja97",
          "checked": "2026-12-02",
          "delivery": "Image record names the model and author, identifies original 319×360 JPEG, and states explicit licence.",
          "rightsNotice": "https://creativecommons.org/licenses/by-sa/3.0/"
        },
        "sourceUrl": "https://commons.wikimedia.org/wiki/File:Image_of_the_Mini-Mill_GX_created_by_Minitech_Machinery_Corporation.jpg",
        "imageOrigin": "independent-photographer",
        "credit": "Photo: Gmninja97 / Wikimedia Commons"
      }
    ],
    "handbooks": [
      {
        "title": "Stanford Minitech-GX Micromill facility User Guide",
        "publisher": "Stanford Nanofabrication Facility",
        "url": "https://snfguide.stanford.edu/files/sections/diplayfiles/user_guide_minitech_gx.pdf",
        "scope": "Stanford’s exact GX facility guide, not an OEM machine manual or a representation of the guarded booth in the room.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "snfguide.stanford.edu",
          "sourceLabel": "Stanford Minitech-GX Micromill facility User Guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 2,417,124-byte standalone facility PDF with named instrument and institutional source record"
        },
        "sourceUrl": "https://snfguide.stanford.edu/guide/docs/reference/minitech-gx-micromill-user-guide",
        "kind": "facility-user-guide",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "The licensed separate photograph and the manufacturer cabinet photograph do not share rights. No file copied, and no original manufacturer user manual established."
  },
  "13-03": {
    "model": "Thermo Fisher Hydra PFIB",
    "photos": [
      {
        "title": "Philipps-Universität Marburg installed Helios 5 Hydra CX PFIB-SEM",
        "publisher": "Marburg Center for Quantum Materials and Sustainable Technologies",
        "url": "https://www.uni-marburg.de/en/marquest/core-facilities/pfib-sem-helios-5-hydra-cx",
        "scope": "Exact Helios 5 Hydra CX selected for the revised Hydra PFIB; not the differently named Hydra UX or a guaranteed optional detector/column match.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "uni-marburg.de",
          "sourceLabel": "Philipps-Universität Marburg installed Helios 5 Hydra CX PFIB-SEM",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact institution model and identified installed image; independent Notre Dame installed CX corroboration"
        },
        "sourceUrl": "https://www.uni-marburg.de/en/marquest/core-facilities/pfib-sem-helios-5-hydra-cx",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Thermo Scientific Helios 5 Hydra CX DualBeam datasheet",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://documents.thermofisher.com/TFS-Assets/MSD/Datasheets/Helios-Hydra-CX-datasheet.pdf",
        "scope": "Original manufacturer technical specification for the exact Hydra 5 CX. It is not a complete user/operator publication for this tool or any pictured local accessory.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Thermo Scientific Helios 5 Hydra CX DualBeam datasheet",
          "checked": "2026-12-02",
          "delivery": "Fed through manufacturer documents domain and opened as actual five-page exact OEM PDF; legacy www host returned direct 403",
          "pages": 5
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/MSD/Datasheets/Helios-Hydra-CX-datasheet.pdf",
        "kind": "manufacturer-datasheet",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "No original full operating publication and no redistribution approval verified. Manufacturer and facility references do not imply applied ion-beam operation."
  },
  "13-04": {
    "model": "Thermo Fisher VolumeScope II",
    "photos": [
      {
        "title": "Thermo Scientific VolumeScope 2 original OEM exterior image",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://documents.thermofisher.com/TFS-Assets/MSD/Datasheets/volumescope-2-lifesciences-datasheet-DS0304.pdf#page=2",
        "scope": "Manufacturer-labelled VolumeScope 2 enclosure, not a first-generation VolumeScope or evidence of the selected workstation accessories. The separate Missouri installation is exterior corroboration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "cabinet-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Thermo Scientific VolumeScope 2 original OEM exterior image",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact four-page OEM PDF and independent Missouri photographed enclosure"
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/MSD/Datasheets/volumescope-2-lifesciences-datasheet-DS0304.pdf",
        "imageOrigin": "manufacturer-reference-image"
      }
    ],
    "handbooks": [
      {
        "title": "Thermo Scientific VolumeScope 2 SEM for Life Sciences datasheet",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://documents.thermofisher.com/TFS-Assets/MSD/Datasheets/volumescope-2-lifesciences-datasheet-DS0304.pdf",
        "scope": "Manufacturer technical specification DS0304 for the exact generation, distinct from any original operator or internal service manual.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Thermo Scientific VolumeScope 2 SEM for Life Sciences datasheet",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 1,161,988-byte four-page PDF with exact generation on cover",
          "pages": 4
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/MSD/Datasheets/volumescope-2-lifesciences-datasheet-DS0304.pdf",
        "kind": "manufacturer-datasheet",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "OEM publication DS0304"
      }
    ],
    "notes": "Exact product generation verified in the OEM material. No original operator book, no cleaning or actual imaging procedure, no copied source."
  },
  "13-06": {
    "model": "Thermo Fisher Glacios 2",
    "photos": [
      {
        "title": "University of Minnesota installed Thermo Scientific Glacios 2 Cryo-TEM photograph",
        "publisher": "University of Minnesota Characterization Facility",
        "url": "https://cse.umn.edu/charfac/thermo-scientific-glacios-2-cryo-tem-life-sciences",
        "scope": "The facility names its white-sided Glacios 2 installation. This is not first-generation Glacios or proof that all published detectors and source options are installed on the revised exterior.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cse.umn.edu",
          "sourceLabel": "University of Minnesota installed Thermo Scientific Glacios 2 Cryo-TEM photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact facility equipment and attributed actual instrument photo"
        },
        "sourceUrl": "https://cse.umn.edu/charfac/thermo-scientific-glacios-2-cryo-tem-life-sciences",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Thermo Scientific Glacios 2 Cryo-TEM datasheet",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://documents.thermofisher.com/TFS-Assets/MSD/Datasheets/glacios2-cryo-tem-smart-epu-falcon4i-direct-electron-ds0491.pdf",
        "scope": "Original published hardware configuration and dimensions, with named options. Not an operator handbook or proof that its specifically described Falcon/Smart EPU configuration exists on the 3D representation.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Thermo Scientific Glacios 2 Cryo-TEM datasheet",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 1,003,406-byte OEM PDF; exact Glacios 2 and separate BR0158 brochure corroborate product"
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/MSD/Datasheets/glacios2-cryo-tem-smart-epu-falcon4i-direct-electron-ds0491.pdf",
        "kind": "manufacturer-datasheet",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "OEM publication DS0491"
      }
    ],
    "notes": "No exact full operator book or reuse rights verified. Detector/configuration caveats apply."
  },
  "13-08": {
    "model": "Leica EM ICE",
    "photos": [
      {
        "title": "Leica EM ICE High Pressure Freezer manufacturer photograph",
        "publisher": "Leica Microsystems",
        "url": "https://www.leica-microsystems.com/fileadmin/global/products/Nano/Leica-EM-ICE-HP-Freezer.jpg",
        "scope": "Original OEM EM ICE photograph, not the older EM PACT family or a comparison of every light/electrical accessory.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "cabinet-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "leica-microsystems.com",
          "sourceLabel": "Leica EM ICE High Pressure Freezer manufacturer photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 226,907-byte manufacturer JPEG with precise EM ICE name and independent exact model specification"
        },
        "sourceUrl": "https://www.leica-microsystems.com/products/sample-preparation-for-electron-microscopy/p/leica-em-ice/specification/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Leica EM ICE original manufacturer technical specifications",
        "publisher": "Leica Microsystems",
        "url": "https://www.leica-microsystems.com/products/sample-preparation-for-electron-microscopy/p/leica-em-ice/specification/",
        "scope": "Exact model dimensions and published specifications web reference. It is not a complete instruction manual or equipment operating authorization.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "leica-microsystems.com",
          "sourceLabel": "Leica EM ICE original manufacturer technical specifications",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 genuine exact title and model-specific manufacturer HTML specification page"
        },
        "sourceUrl": "https://www.leica-microsystems.com/products/sample-preparation-for-electron-microscopy/p/leica-em-ice/specification/",
        "kind": "manufacturer-technical-reference",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "DTU’s exact equipment page states its actual instruction manual requires login. No attempt to gain access, no sequestered handbook or assumed rights."
  },
  "13-14": {
    "model": "Thermo Scientific HM325A",
    "photos": [
      {
        "title": "Thermo Scientific HM 325 rotary microtome manufacturer exterior photograph",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://assets.thermofisher.com/TFS-Assets/APD/product-images/HM%20325%20Microtome.jpg-650.jpg",
        "scope": "Exact HM 325 chassis photograph. The picture does not alone distinguish 902100A order-kit clamp and E blade-carrier options; those are documented separately.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "HM325-chassis-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "assets.thermofisher.com",
          "sourceLabel": "Thermo Scientific HM 325 rotary microtome manufacturer exterior photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 original 36,067-byte image with HM 325 named; exact 902100A separately listed by OEM"
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/APD/Catalogs/M70002%20APD%20AmeriCat_FINALMIDRES.pdf#page=43",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Thermo Scientific Americas Catalog — HM 325 and 902100A ordering configuration",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://documents.thermofisher.com/TFS-Assets/APD/Catalogs/M70002%20APD%20AmeriCat_FINALMIDRES.pdf#page=43",
        "scope": "Original model-specific catalog page explicitly identifies 902100A and accessory bundle. This is not the genuine enclosed printed instruction manual, nor proof the dry model includes every accessory.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-SKU-listed",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Thermo Scientific Americas Catalog — HM 325 and 902100A ordering configuration",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 30,458,056-byte catalog; named model, exact 902100A and product figure checked at p.43"
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/APD/Catalogs/M70002%20APD%20AmeriCat_FINALMIDRES.pdf",
        "kind": "manufacturer-configuration-catalog",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Fisher’s order page says an instruction manual is included in the product package but does not supply a confirmed downloadable owner book. Do not infer extra model names or live slicing."
  },
  "13-15": {
    "model": "Bruker SkyScan 1272 CMOS Edition",
    "photos": [
      {
        "title": "Bruker SKYSCAN 1272 CMOS Edition named exterior reference image",
        "publisher": "Bruker",
        "url": "https://tecnasa.es/wp-content/uploads/2024/07/microCT-SKYSCAN-1272-CMOS.pdf#page=1",
        "scope": "Exact OEM CMOS Edition marketing image. Case identification comes from the original brochure cover, not an inferred installed detector from a generic 1272 photograph.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "CMOS-model-catalog-reference",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tecnasa.es",
          "sourceLabel": "Bruker SKYSCAN 1272 CMOS Edition named exterior reference image",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual manufacturer twelve-page CMOS Edition PDF at distributor repository"
        },
        "sourceUrl": "https://tecnasa.es/wp-content/uploads/2024/07/microCT-SKYSCAN-1272-CMOS.pdf",
        "imageOrigin": "manufacturer-reference-image"
      },
      {
        "title": "EMBL installed SKYSCAN 1272 instrument photograph",
        "publisher": "European Molecular Biology Laboratory",
        "url": "https://www.embl.org/groups/electron-microscopy-core-facility/wp-content/uploads/2023/04/microCT-1024x768.jpg",
        "scope": "Real EMBL-installed 1272 exterior. Its labelled photo does not independently identify the CMOS detector generation, so it is a family comparison instead of exact CMOS evidence.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "detector-generation-unestablished",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "embl.org",
          "sourceLabel": "EMBL installed SKYSCAN 1272 instrument photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 real 67,533-byte photograph; institution names SKYSCAN 1272, not definite CMOS variant"
        },
        "sourceUrl": "https://www.embl.org/groups/electron-microscopy-core-facility/bruker-skyscan-1272-microct/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Bruker SKYSCAN 1272 CMOS Edition product brochure and technical specifications",
        "publisher": "Bruker",
        "url": "https://tecnasa.es/wp-content/uploads/2024/07/microCT-SKYSCAN-1272-CMOS.pdf",
        "scope": "Original exact CMOS Edition product and hardware technical publication hosted by a distributor. Distinct from the legacy 1272 product or any original operating handbook.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "CMOS-specific",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "tecnasa.es",
          "sourceLabel": "Bruker SKYSCAN 1272 CMOS Edition product brochure and technical specifications",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 6,339,214-byte manufacturer PDF, twelve pages, printed exact CMOS Edition on cover and hardware specs",
          "pages": 12
        },
        "sourceUrl": "https://tecnasa.es/wp-content/uploads/2024/07/microCT-SKYSCAN-1272-CMOS.pdf",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "Tecnasa equipment documents"
      }
    ],
    "notes": "No verified original operator handbook. Photo rights are independent of the exact brochure, including where another institution used the related 1272."
  },
  "14-04": {
    "model": "Anton Paar MCR 302",
    "photos": [
      {
        "title": "Northwestern University Anton Paar MCR 302 exterior photograph",
        "publisher": "Northwestern University",
        "url": "https://sites.northwestern.edu/materialschar/files/2020/04/Anton-Paar-MCR-302.jpg",
        "scope": "The historical MCR 302 chassis, not a newer MCR 302e. The photograph does not itself establish the dry exhibit’s selected low contact fixture or option equivalence.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "legacy-chassis-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "sites.northwestern.edu",
          "sourceLabel": "Northwestern University Anton Paar MCR 302 exterior photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 12,295-byte exact named Northwestern file after official CDN redirect, cited exact model page corroborates distinction"
        },
        "sourceUrl": "https://crn.northwestern.edu/core-facilities/antec/equipment/mcr-302-rheometer/",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [],
    "notes": "Duke’s public exact-looking rheometer link actually prints MCR302e on its cover, so it is excluded. Genuine legacy C92IB001EN-J exists but no authorized manufacturer/institutional delivery was verified."
  },
  "01-03": {
    "model": "Lenovo ThinkStation P7 / 1× NVIDIA RTX 6000 Ada",
    "photos": [
      {
        "title": "Lenovo ThinkStation P7 official studio image",
        "publisher": "Lenovo",
        "url": "https://download.lenovo.com/images/ProdImageDesktops/thinkstation_p7.png",
        "scope": "Exact ThinkStation P7 enclosure image. The exterior does not establish the GPU, slot population, RAM or other internal option of a particular shipped machine.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "P7-chassis-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "download.lenovo.com",
          "sourceLabel": "Lenovo ThinkStation P7 official studio image",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 32,289-byte original Lenovo PNG; exact P7 model and product link"
        },
        "sourceUrl": "https://pcsupport.lenovo.com/us/en/products/workstations/thinkstation-p-series-workstations/thinkstation-p7/documentation/doc_userguide",
        "imageOrigin": "manufacturer-reference-image"
      }
    ],
    "handbooks": [
      {
        "title": "Lenovo User Guide - ThinkStation P7",
        "publisher": "Lenovo",
        "url": "https://support.lenovo.com/us/en/documentation/thinkstation_p7",
        "scope": "Original model-specific complete navigable web guide. It is not the separate hardware-maintenance book or a guide for the older P700 series.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "support.lenovo.com",
          "sourceLabel": "Lenovo User Guide - ThinkStation P7",
          "checked": "2026-12-02",
          "delivery": "Actual publisher HTML title, edition and navigable web sections reached in public reader; direct automated HEAD from this environment returned 403, not a claimed direct PDF"
        },
        "sourceUrl": "https://support.lenovo.com/us/en/documentation/thinkstation_p7",
        "kind": "web-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Tenth Edition, August 2026"
      },
      {
        "title": "Lenovo ThinkStation P7 (Intel) Hardware Maintenance Manual",
        "publisher": "Lenovo",
        "url": "https://download.lenovo.com/pccbbs/thinkcentre_pdf/p7_intel_hmm.pdf",
        "scope": "Official P7 hardware/service and assembly publication. Distinct from the original user guide; does not verify a single RTX 6000 Ada board in every chassis.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "P7-chassis-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "download.lenovo.com",
          "sourceLabel": "Lenovo ThinkStation P7 (Intel) Hardware Maintenance Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 86,183,745-byte actual Lenovo PDF; official platform link and separate maintenance publication checked. Print edition not asserted for the current download."
        },
        "sourceUrl": "https://pcsupport.lenovo.com/us/en/products/workstations/thinkstation-p-series-workstations/thinkstation-p7/documentation/doc_userguide",
        "kind": "service-manual",
        "publisherRole": "manufacturer",
        "completePublication": true
      }
    ],
    "notes": "The enclosure, owner guide, and maintenance publication are separate. The single chosen GPU is a documented configuration of the exhibit, not an inference from the studio image."
  },
  "03-09": {
    "model": "Lindberg/Blue M tube furnace (configuration pending)",
    "photos": [
      {
        "title": "Lindberg/Blue M Mini-Mite tube furnace original exterior photograph",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://documents.thermofisher.com/TFS-Assets/LED/brochures/LED-FurnacesBrochure-BRFURNACE0316-EN.pdf#page=15",
        "scope": "OEM pictured Mini-Mite family enclosure and adjacent catalog list for TF55035A-1, the revised exhibit’s cold case. The family photograph alone does not identify a printed serial or all controller/tube options.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "Mini-Mite-exterior-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Lindberg/Blue M Mini-Mite tube furnace original exterior photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 1,530,641-byte manufacturer PDF; p.15 named Mini-Mite and individual TF55035A-1 ordering row"
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/LED/brochures/LED-FurnacesBrochure-BRFURNACE0316-EN.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Lindberg/Blue M Mini-Mite Tube Furnace Installation and Operation Manual",
        "publisher": "Lindberg/Blue M (Thermo Fisher Scientific)",
        "url": "https://mrsec.ucsd.edu/wp-content/uploads/2024/01/LindbergBlue-Mini-Mite-Tube-Furnace-Operation-Manual.pdf",
        "scope": "Genuine original shared TF55030-series user book explicitly names the TF55035A base model. Its printed table does not establish every TF55035A-1 suffix accessory, and the exhibit contains no working tube or heat.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "TF55035A-base-family",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "mrsec.ucsd.edu",
          "sourceLabel": "Lindberg/Blue M Mini-Mite Tube Furnace Installation and Operation Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 33-page 2,634,170-byte original PDF; printed cover issue and named TF55035A base model",
          "pages": 33
        },
        "sourceUrl": "https://knowledge1.thermofisher.com/Lab_Equipment/Lab_Ovens_and_Furnaces/Furnaces/Furnace_Operator_Manuals/304243H01_-_Lindberg_Blue_Mini-Mite_Tube_Furnace_-_Installation_and_Operation_Manual",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "304243H01 Rev. F; © 2013",
        "custodian": "UC San Diego Materials Research Science and Engineering Center"
      },
      {
        "title": "Thermo Scientific Mini-Mite furnace ordering and exterior reference",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://documents.thermofisher.com/TFS-Assets/LED/brochures/LED-FurnacesBrochure-BRFURNACE0316-EN.pdf#page=15",
        "scope": "The original catalog specifically lists the revised exterior’s TF55035A-1 SKU. It is a hardware product reference, not a separate exact-model handbook.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-sku-listed",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Thermo Scientific Mini-Mite furnace ordering and exterior reference",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 20-page manufacturer brochure; order suffix TF55035A-1 explicitly checked at p.15",
          "pages": 20
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/LED/brochures/LED-FurnacesBrochure-BRFURNACE0316-EN.pdf",
        "kind": "manufacturer-configuration-catalog",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Base inventory remains configuration-pending. The selected cold model is documented distinctly from the original manual’s broader covered variants."
  },
  "06-05": {
    "model": "Inovenso NE200 (research candidate)",
    "photos": [
      {
        "title": "Inovenso NE200 manufacturer three-quarter enclosure image",
        "publisher": "Inovenso",
        "url": "https://www.inovenso.com/wp-content/uploads/2018/06/NE200-electrospinning-machine-2-1100x550-1.png",
        "scope": "Exact published NE200 enclosure reference. It does not identify collector options or certify any generator or material process in the sealed exhibit.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "documented-enclosure-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "inovenso.com",
          "sourceLabel": "Inovenso NE200 manufacturer three-quarter enclosure image",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 manufacturer PNG, 622,710 bytes, exact model-side image and authoritative product page"
        },
        "sourceUrl": "https://www.inovenso.com/portfolio-view/ne200-electrospinning-machine/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Inovenso NE200 Product Information",
        "publisher": "Inovenso",
        "url": "https://www.inovenso.com/wp-content/uploads/2022/07/NE200_Product_Information_Upd_21JULY.pdf",
        "scope": "Model-specific original manufacturer product/specification sheet for the enclosed NE200. This is not the original operator handbook and establishes no operating procedure.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "inovenso.com",
          "sourceLabel": "Inovenso NE200 Product Information",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 482,741-byte OEM PDF, model explicitly identified on product sheet and product record"
        },
        "sourceUrl": "https://www.inovenso.com/portfolio-view/ne200-electrospinning-machine/",
        "kind": "manufacturer-datasheet",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Manufacturer datasheet and optical reference only. No exact full operator book or copying grant verified."
  },
  "06-06": {
    "model": "Elmarco NS LAB",
    "photos": [
      {
        "title": "Elmarco original NS LAB closed-enclosure photograph",
        "publisher": "Elmarco",
        "url": "https://www.elmarco.com/media/121-elmarco-nano-lab-9-1280x600-eafcf08c.jpg",
        "scope": "Exact NS LAB platform enclosure shown by its manufacturer. This does not identify every accessory or the 3S500U companion configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "standalone-enclosure",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "elmarco.com",
          "sourceLabel": "Elmarco original NS LAB closed-enclosure photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 original 123,082-byte exact OEM JPEG and actual model-specific product page"
        },
        "sourceUrl": "https://www.elmarco.com/product-lines/laboratory-equipment",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Elmarco NS LAB original manufacturer model and technical reference",
        "publisher": "Elmarco",
        "url": "https://www.elmarco.com/product-lines/laboratory-equipment",
        "scope": "Named exact platform exterior and manufacturer specification webpage. It is not a downloadable full operator book.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "elmarco.com",
          "sourceLabel": "Elmarco NS LAB original manufacturer model and technical reference",
          "checked": "2026-12-02",
          "delivery": "Live genuine manufacturer model page; dormant published case and same-name specifications checked"
        },
        "sourceUrl": "https://www.elmarco.com/product-lines/laboratory-equipment",
        "kind": "manufacturer-technical-reference",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Indexed manufacturer profile on a distributor server returned live 404. Link to the functioning OEM technical page, not the broken file or an assumed manual."
  },
  "07-01": {
    "model": "Thermo Scientific 1300 Series Class II A2 · catalog 1305",
    "photos": [
      {
        "title": "Thermo Scientific 1305 identified cabinet gallery",
        "publisher": "American Instrument Exchange",
        "url": "https://www.americaninstrument.com/products/thermo-1305-biosafety-cabinet-0870vv-bio-cab",
        "scope": "Actual catalog 1305 unit shown in its identified equipment gallery. The photo does not substantiate facility certification, ventilation performance, or another 1300 variant.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-catalog-1305-exterior",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "americaninstrument.com",
          "sourceLabel": "Thermo Scientific 1305 identified cabinet gallery",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact unit gallery; independent OEM 1305 model table checked"
        },
        "sourceUrl": "https://www.americaninstrument.com/products/thermo-1305-biosafety-cabinet-0870vv-bio-cab",
        "imageOrigin": "equipment-gallery-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Thermo Scientific 1300 Series Class II, Type A2 Biological Safety Cabinet Operating Manual",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://documents.thermofisher.com/TFS-Assets/LED/manuals/1300-A2-BSC-User-Manual.pdf",
        "scope": "Original shared cabinet publication explicitly lists catalog 1305. It is documentary reference, not evidence of certified containment or a functional cabinet in the exhibit.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "1305-explicitly-listed",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Thermo Scientific 1300 Series Class II, Type A2 Biological Safety Cabinet Operating Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 76-page 2,127,432-byte OEM PDF; printed part/revision and explicit 1305 applicability table",
          "pages": 76
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/LED/manuals/1300-A2-BSC-User-Manual.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "7021355 Rev. 20"
      }
    ],
    "notes": "Exact cabinet and original manufacturer reference only. Do not infer any biological containment capability of the passive sealed model."
  },
  "07-02": {
    "model": "Thermo Scientific HERAcell VIOS 160i",
    "photos": [
      {
        "title": "Thermo Scientific HERAcell VIOS 160i identified hardware gallery",
        "publisher": "New Life Scientific",
        "url": "https://newlifescientific.com/products/thermo-scientific-heracell-vios-160i-stainless-steel-co2-incubator-with-cart-1",
        "scope": "Named actual 160i enclosure in the original custodian gallery. The depicted cart and local ancillary settings are not part of the model and this is not a 250i.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "160i-chassis-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "newlifescientific.com",
          "sourceLabel": "Thermo Scientific HERAcell VIOS 160i identified hardware gallery",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact identified 160i hardware gallery; title and manufacturer variant corroborated"
        },
        "sourceUrl": "https://newlifescientific.com/products/thermo-scientific-heracell-vios-160i-stainless-steel-co2-incubator-with-cart-1",
        "imageOrigin": "equipment-gallery-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Thermo Scientific HERAcell VIOS 160i and 250i Operating Manual",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://knowledge1.thermofisher.com/@api/deki/files/37464/50144132-EN_-_Rev_A_-_Heracell_Vios_160i_and_250i_CO2_Incubators_Operating_Manual.pdf?revision=1",
        "scope": "Original shared equipment manual names and differentiates 160i and 250i. Only the 160i inactive enclosure is supported here, with no live experiment, environmental control or culturing represented.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "160i-explicitly-listed",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "knowledge1.thermofisher.com",
          "sourceLabel": "Thermo Scientific HERAcell VIOS 160i and 250i Operating Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 7,208,916-byte OEM PDF (literal @ path); repository independently matches SKU/revision and both instrument models"
        },
        "sourceUrl": "https://knowledge1.thermofisher.com/Manual_Repository/50144132-EN_-_Rev_A_-_Heracell_Vios_160i_and_250i_CO2_Incubators_Operating_Manual",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "50144132-EN Rev. A"
      }
    ],
    "notes": "The 160i enclosure and a shared original publication are separately identified; no fixture/culture configuration or process stated."
  },
  "07-07": {
    "model": "Thermo Scientific Countess FL3",
    "photos": [
      {
        "title": "Invitrogen Countess 3 FL exact manufacturer cover photograph",
        "publisher": "Invitrogen (Thermo Fisher Scientific)",
        "url": "https://documents.thermofisher.com/TFS-Assets/LSG/manuals/MAN0019567-Countess-3FL-Automated-Cell-Counter-UG.pdf#page=1",
        "scope": "The photographed front is marked Countess 3 FL, official word order. This is distinct from the standard Countess 3 and does not assert installed fluorescence-module options.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-FL-chassis",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Invitrogen Countess 3 FL exact manufacturer cover photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 14,442,408-byte OEM cover PDF confirmed at both primary domains; pictured Countess 3 FL label checked"
        },
        "sourceUrl": "https://assets.fishersci.com/TFS-Assets/LSG/manuals/MAN0019567-Countess-3FL-Automated-Cell-Counter-UG.pdf#page=1",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Invitrogen Countess 3 FL Automated Cell Counter User Guide",
        "publisher": "Invitrogen (Thermo Fisher Scientific)",
        "url": "https://documents.thermofisher.com/TFS-Assets/LSG/manuals/MAN0019567-Countess-3FL-Automated-Cell-Counter-UG.pdf",
        "scope": "Original manual for the exact Countess 3 FL instrument, not the older E.0 PDF variant, the non-FL product, or the SAE administrative guide.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Invitrogen Countess 3 FL Automated Cell Counter User Guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 14,442,408-byte publisher PDF; exact cover title and printed F authenticated independently through Fisher assets"
        },
        "sourceUrl": "https://assets.fishersci.com/TFS-Assets/LSG/manuals/MAN0019567-Countess-3FL-Automated-Cell-Counter-UG.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "MAN0019567, Revision F"
      }
    ],
    "notes": "The original rounded datasheet label FL3 is retained for registry continuity, not used to invent an alternative model. Instrument is unpowered."
  },
  "07-11": {
    "model": "Molecular Devices SpectraMax i3x (closed standalone)",
    "photos": [
      {
        "title": "Kansas State University standalone SpectraMax i3x photograph",
        "publisher": "Kansas State University College of Veterinary Medicine",
        "url": "https://www.vet.k-state.edu/images/anatomy-physiology/core-labs/nanotechnology-core/nicks-spectramax.png",
        "scope": "Original facility photograph of the standalone unit, without the separate MiniMax 300 accessory pictured in some manufacturer promotional layouts.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "standalone-reader-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "vet.k-state.edu",
          "sourceLabel": "Kansas State University standalone SpectraMax i3x photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 771,414-byte university PNG; standalone exterior named by original reference"
        },
        "sourceUrl": "https://www.vet.k-state.edu/images/anatomy-physiology/core-labs/nanotechnology-core/nicks-spectramax.png",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Molecular Devices SpectraMax i3x Multi-Mode Microplate Reader User Guide",
        "publisher": "Molecular Devices",
        "url": "https://www.moleculardevices.com/sites/default/files/en/assets/user-guide/br/spectramax-i3x-user-guide-5039228g.pdf",
        "scope": "Authentic original user guide covers SpectraMax i3x and an optional separate MiniMax 300 Imaging Cytometer. The latter is named on the cover but is not part of the standalone virtual exhibit.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "standalone-and-optional-accessory-distinguished",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "moleculardevices.com",
          "sourceLabel": "Molecular Devices SpectraMax i3x Multi-Mode Microplate Reader User Guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 175-page 7,005,340-byte manufacturer PDF; printed issue/date and exact instrument verified; written permission required for reproduction",
          "pages": 175
        },
        "sourceUrl": "https://www.moleculardevices.com/sites/default/files/en/assets/user-guide/br/spectramax-i3x-user-guide-5039228g.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "5039228 G, August 2025"
      }
    ],
    "notes": "Stand-alone reader photograph and shared published handbook do not imply modeled optics, cartridges or imaging."
  },
  "07-13": {
    "model": "Worthington LS6000 with CS100 (reference configuration)",
    "photos": [
      {
        "title": "LS6000 with CS100 controller identified product photograph",
        "publisher": "MiTeGen",
        "url": "https://www.mitegen.com/product/worthington-ls6000-cs100-sample-storage-refrigerator-with-controller/",
        "scope": "Product custodian explicitly identifies LS6000-CS100 as the paired reference. The listing uses current IC Biomedical and archived Taylor Wharton/Worthington naming; no specific nameplate vintage inferred.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "LS6000-CS100-pair",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "mitegen.com",
          "sourceLabel": "LS6000 with CS100 controller identified product photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact named LS6000 and CS100 gallery; independent current manufacturer lists this available pairing"
        },
        "sourceUrl": "https://www.mitegen.com/product/worthington-ls6000-cs100-sample-storage-refrigerator-with-controller/",
        "imageOrigin": "distributor-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "IC Biomedical LS-Series CS100 Controller Technical Manual",
        "publisher": "IC Biomedical",
        "url": "https://icbiomedical.com/wp-content/uploads/2025/07/MNL012-MANUAL-CS100-LS-Series.pdf",
        "scope": "Original complete technical guide of the CS100 controller accessory on the LS series. Exact controller pairing is established separately by the LS6000 product record. This is not an original whole LS6000 vessel book or evidence of any wet/cryogenic operation.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "CS100-LS-controller-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "icbiomedical.com",
          "sourceLabel": "IC Biomedical LS-Series CS100 Controller Technical Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 26-page 2,816,703-byte OEM technical manual; original item label in publisher knowledge center and paired model in product catalog",
          "pages": 26
        },
        "sourceUrl": "https://icbiomedical.com/products/laboratory-systems/",
        "kind": "module-user-guide",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "MNL012"
      }
    ],
    "notes": "General liquid-dewar guide did not identify the exact LS6000; no stronger full vessel operator claim made."
  },
  "07-14": {
    "model": "Thermo Scientific TSX60086A (legacy exterior)",
    "photos": [
      {
        "title": "Thermo Scientific TSX60086A identified legacy front photograph",
        "publisher": "New Life Scientific",
        "url": "https://newlifescientific.com/cdn/shop/files/59339156.jpg",
        "scope": "Exact legacy exterior from the original used equipment gallery; separate same-source nameplate image corroborates its designation, not a later branded or optional backup configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "legacy-TSX60086A-exterior",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "newlifescientific.com",
          "sourceLabel": "Thermo Scientific TSX60086A identified legacy front photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 156,738-byte legacy cabinet photo; separate associated rear/nameplate photo verified"
        },
        "sourceUrl": "https://newlifescientific.com/cdn/shop/files/59339156.jpg",
        "imageOrigin": "equipment-gallery-photograph"
      },
      {
        "title": "Thermo Scientific TSX60086A rear and identification photograph",
        "publisher": "New Life Scientific",
        "url": "https://newlifescientific.com/cdn/shop/files/59339166.jpg",
        "scope": "Same documented unit, identifying data plate and rear; distinct from the front photo and not a claim of identical later control firmware.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "same-unit-nameplate",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "newlifescientific.com",
          "sourceLabel": "Thermo Scientific TSX60086A rear and identification photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 215,147-byte source photograph and manufacturer exact SKU technical record independently checked"
        },
        "sourceUrl": "https://knowledge1.thermofisher.com/Lab_Equipment/Cold_Storage_Systems/Cold_Storage_Technical_Data_Sheets/ULT_Freezer_Technical_Data_Sheets/Thermo_Scientific_Ultra_Low_Temperature_Freezer_TSX60086A_-_Technical_Data_Sheet",
        "imageOrigin": "equipment-gallery-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Thermo Scientific ULT TSX Series Installation and Operation Manual",
        "publisher": "Thermo Fisher Scientific",
        "url": "https://knowledge1.thermofisher.com/@api/deki/files/46136/328442H01_-_Rev_Q_-_Thermo_Scientific_ULT_TSX_Series_-_User_Manual.pdf.pdf?revision=1",
        "scope": "Original shared TSX reference. OEM repository identifies TSX60086A among directly covered models, but lists multiple print editions and does not guarantee that every control revision matches the referenced older cabinet.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "TSX60086A-explicitly-listed",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "knowledge1.thermofisher.com",
          "sourceLabel": "Thermo Scientific ULT TSX Series Installation and Operation Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 34,364,549-byte OEM PDF on literal @ path; source explicitly lists exact base SKU, edition and separate manual revisions"
        },
        "sourceUrl": "https://knowledge1.thermofisher.com/Lab_Equipment/Cold_Storage_Systems/Cold_Storage_Equipment_Operator_Manuals/ULT_Freezer_Operator_Manuals/Thermo_Scientific_Operator_Manuals/328442H01_-_Thermo_Scientific_ULT_TSX_Gen_2_Series_-_Installation_and_Operation_Manual",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "328442H01 Rev. Q; manufacturer repository dated 10 January 2024"
      }
    ],
    "notes": "Original legacy photographs and published family manual are not claims of modeled refrigeration, storage protocols or present firmware."
  },
  "14-12": {
    "model": "ESPEC SH series (candidate)",
    "photos": [
      {
        "title": "ESPEC SH-262 opaque-door original right-front photograph",
        "publisher": "Tanaka Trading",
        "url": "https://img.3915.jp/img/12816-1.JPG",
        "scope": "The exactly labeled photographed unit is SH-262, 2022 and no window, selected for the revised sealed enclosure. It is not the neighboring SH-261 naming in the manufacturer URL.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-solid-door-SH-262",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "img.3915.jp",
          "sourceLabel": "ESPEC SH-262 opaque-door original right-front photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 30,912-byte equipment image and separately HTTP 200 exact named unit 12816"
        },
        "sourceUrl": "https://www.3915.jp/hp01/012816.html",
        "imageOrigin": "equipment-gallery-photograph"
      },
      {
        "title": "ESPEC SH-262 same opaque-door unit left-front photograph",
        "publisher": "Tanaka Trading",
        "url": "https://img.3915.jp/img/12816-2.JPG",
        "scope": "Alternate exterior view of the same original gallery’s SH-262 actual case. Not evidence of an interpretable fascia or working controls.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "same-unit-SH-262",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "img.3915.jp",
          "sourceLabel": "ESPEC SH-262 same opaque-door unit left-front photograph",
          "checked": "2026-12-02",
          "delivery": "Source unit gallery presents an alternate actual view of the same labeled unit, not another variant"
        },
        "sourceUrl": "https://www.3915.jp/hp01/012816.html",
        "imageOrigin": "equipment-gallery-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "ESPEC Bench-top Type Temperature (& Humidity) Chamber Series — SH-262 technical reference",
        "publisher": "ESPEC",
        "url": "https://hielkematest.nl/wp-content/uploads/2017/10/Benchtop-SU-SH.pdf#page=11",
        "scope": "Complete original technical brochure for the SH/SU family. Exact SH-262 outline and controls depiction are documented separately from SH-242, SU-series or the facility installation; not an owner/operator handbook.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "SH-262-outline",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "hielkematest.nl",
          "sourceLabel": "ESPEC Bench-top Type Temperature (& Humidity) Chamber Series — SH-262 technical reference",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 22-page 2,281,035-byte manufacturer brochure; p.11 dimension drawing and current official exact titled SH-262 product corroborated",
          "pages": 22
        },
        "sourceUrl": "https://espec.com/na/products/model/sh_261",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "Hielkema Test OEM publications archive"
      }
    ],
    "notes": "No full authoritative operator volume verified. ESPEC openly names the exact SH-262 at an old /sh_261 URL; the id in that URL is not the pictured model."
  },
  "16-10": {
    "model": "Branson benchtop ultrasonic cleaner (exact model pending)",
    "photos": [
      {
        "title": "Bransonic legacy CPX1800H exterior reference photograph",
        "publisher": "Next Day Automation",
        "url": "https://www.nextdayautomation.com/cdn/shop/files/SB212411-01jpg.jpg?v=1771005821",
        "scope": "Photographed legacy BRANSON / 1800 fascia matches the selected CPX1800H exterior. The front itself does not establish every regional hardware suffix or imply the broader original inventory model is confirmed.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "CPX1800H-legacy-fascia",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nextdayautomation.com",
          "sourceLabel": "Bransonic legacy CPX1800H exterior reference photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 135,402-byte retailer photograph; modeled unsuffixed CPX1800H and separate regional variants checked against original manual"
        },
        "sourceUrl": "https://www.nextdayautomation.com/cdn/shop/files/SB212411-01jpg.jpg?v=1771005821",
        "imageOrigin": "equipment-gallery-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Branson Ultrasonics Ultrasonic Bath Operator’s Manual",
        "publisher": "Branson Ultrasonics Corporation",
        "url": "https://www.nist.gov/system/files/documents/2022/04/05/Branson%203800%20manual.pdf",
        "scope": "Authentic older shared Bransonic full operator volume explicitly distinguishes the unsuffixed CPX1800H in North America from the E, J, and C variants. The NIST archive filename mentions 3800, but the book itself covers 1800 and the other named capacities. No acoustic or liquid operation represented.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "unsuffixed-CPX1800H-included",
        "rights": "Link only. NIST is the institutional custodian; the reproduced volume is from its manufacturer and agency hosting is not reproduction permission.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "nist.gov",
          "sourceLabel": "Branson Ultrasonics Ultrasonic Bath Operator’s Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 64-page 486,205-byte OEM PDF; printed code/revision and North America CPX1800H row verified",
          "pages": 64
        },
        "sourceUrl": "https://www.nist.gov/system/files/documents/2022/04/05/Branson%203800%20manual.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "100-214-294 Rev. 3",
        "custodian": "National Institute of Standards and Technology"
      }
    ],
    "notes": "Exact original selection is for the revised passive reference only. The newer current manufacturer Rev. 10 indexed PDF returned a direct 403 from this environment, so the actual accessible legacy volume is the stronger scoped reference."
  },
  "08-05": {
    "model": "ficonTEC FL-300, UC Davis–style optical/flip-chip cell",
    "photos": [
      {
        "title": "UC Davis actual ficonTEC FL-300 facility photograph",
        "publisher": "UC Davis Center for Nano-MicroManufacturing",
        "url": "https://cnm2.ucdavis.edu/equipment/ficontec-fl-300-optoelectronicflip-chip-die-bonder",
        "scope": "Exact installed FL-300 shown by the facility record. Local optical modules and optional fixtures are not identified solely from the cabinet.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "UC-Davis-reference-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cnm2.ucdavis.edu",
          "sourceLabel": "UC Davis actual ficonTEC FL-300 facility photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact university tool page with named associated FL-300 photograph; independent UC Berkeley FL300 figure corroborates model"
        },
        "sourceUrl": "https://cnm2.ucdavis.edu/equipment/ficontec-fl-300-optoelectronicflip-chip-die-bonder",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "ficonTEC FL300 original manufacturer catalog",
        "publisher": "ficonTEC Service GmbH",
        "url": "https://pdf.directindustry.com/pdf/ficontec-service-gmbh/fl300/127043-788571.html",
        "scope": "Original author-issued FL300 catalog as preserved in an industry product-catalog listing. It is documentary configuration information, not the full model operation manual or a direct PDF validated here.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "legacy-FL300-series-options",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "pdf.directindustry.com",
          "sourceLabel": "ficonTEC FL300 original manufacturer catalog",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact OEM-branded catalog HTML and labeled illustrated sheets in its archived product catalog"
        },
        "sourceUrl": "https://pdf.directindustry.com/pdf/ficontec-service-gmbh/fl300/127043-788571.html",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "DirectIndustry manufacturer catalogue viewer"
      }
    ],
    "notes": "UC Davis-style installed appearance only. No publicly verified complete OEM operator book or photo-redistribution permission."
  },
  "08-06": {
    "model": "Nordson DAGE legacy 4000 / WP100g cartridge",
    "photos": [
      {
        "title": "Nordson DAGE legacy 4000 Bondtester original catalog photograph",
        "publisher": "Nordson DAGE",
        "url": "https://www.elexind.it/storage/314/4000-Brochure.pdf#page=2",
        "scope": "Legacy 4000 console shown in the manufacturer's original 4000 brochure, not the later 4000Plus. Part-level WP100g applicability is independently identified by the facility, not assumed from this photograph.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "legacy-4000-exterior-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "elexind.it",
          "sourceLabel": "Nordson DAGE legacy 4000 Bondtester original catalog photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual OEM PDF brochure at distributor; labeled legacy 4000 exterior is distinct from alternate models"
        },
        "sourceUrl": "https://www.elexind.it/storage/314/4000-Brochure.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Nordson DAGE 4000 Bondtester original brochure",
        "publisher": "Nordson DAGE",
        "url": "https://www.elexind.it/storage/314/4000-Brochure.pdf",
        "scope": "Original legacy 4000 hardware and configuration overview. This is not the specific owner/operator handbook and does not verify the operation of every pictured adapter.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "elexind.it",
          "sourceLabel": "Nordson DAGE 4000 Bondtester original brochure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual four-page 1,128,988-byte manufacturer PDF with exact legacy 4000 title",
          "pages": 4
        },
        "sourceUrl": "https://www.elexind.it/storage/314/4000-Brochure.pdf",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "Elexind distributor publication archive"
      }
    ],
    "notes": "Independent Fraunhofer source names WP100g for DAGE 4000. The current direct endpoint did not serve reliably; it is not passed off as a working manual. 4000HS operating material not substituted for this model."
  },
  "11-01": {
    "model": "Doric programmable LED driver / LEDFLS family",
    "photos": [
      {
        "title": "Doric programmable LED Driver one-knob enclosure photograph",
        "publisher": "Doric Lenses",
        "url": "https://neuro.doriclenses.com/cdn/shop/files/LEDD_2_480.jpg?v=1757428885",
        "scope": "Manufacturer one-knob driver exterior used for the LEDD1 visual reference. Other LEDD channel counts and the enclosed LEDFLS are separate equipment configurations.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "one-channel-LEDD-exterior-reference",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "neuro.doriclenses.com",
          "sourceLabel": "Doric programmable LED Driver one-knob enclosure photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 14,593-byte OEM JPEG; product catalogue independently lists 1-, 2- and 4-channel variants"
        },
        "sourceUrl": "https://neuro.doriclenses.com/products/led-drivers",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Doric LED Light Source User Manual",
        "publisher": "Doric Lenses",
        "url": "https://doriclenses.com/downloads/UserManual/UserManual_LED_Light_Source_V2.1.1.pdf",
        "scope": "Original shared manual for the LED light source and driver family. Its labeled materials include the selected LEDD_1 one-channel driver; this is not the distinct LED fiber-optic rotary-joint publication.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "LEDD-one-channel-in-shared-manual",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "doriclenses.com",
          "sourceLabel": "Doric LED Light Source User Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 16,682,195-byte OEM PDF; official manual index and exact LEDD_1 internal label independently verified"
        },
        "sourceUrl": "https://neuro.doriclenses.com/pages/user-manuals",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Version 2.1.1"
      }
    ],
    "notes": "The original LED-D source does not imply powered control in the documentary model."
  },
  "11-02": {
    "model": "Doric CLDM + LDMD-1 (capped exteriors)",
    "photos": [
      {
        "title": "Doric exact single-channel LDMD-1 laser diode module driver photograph",
        "publisher": "Doric Lenses",
        "url": "https://neuro.doriclenses.com/cdn/shop/files/LDMD_1_480x_128d8773-b31c-4a2c-86e7-9e10260c6ecd.jpg?v=1757428868&width=480",
        "scope": "Exact one-channel driver exterior, not a 2- or 4-channel model. The linked CLDM enclosure is a separate component.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "single-channel-driver",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "neuro.doriclenses.com",
          "sourceLabel": "Doric exact single-channel LDMD-1 laser diode module driver photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 15,681-byte official product JPEG with exact one-channel asset label"
        },
        "sourceUrl": "https://neuro.doriclenses.com/products/laser-diode-module-drivers",
        "imageOrigin": "manufacturer-photograph"
      },
      {
        "title": "Doric original capped Connectorized Laser Diode Module photograph",
        "publisher": "Doric Lenses",
        "url": "https://neuro.doriclenses.com/cdn/shop/files/CLDM_V02_480.jpg?v=1757428866&width=480",
        "scope": "Exact CLDM housing family; capped configuration is shown. The photograph does not establish an individual emitting element or optical variant.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "capped-CLDM-housing",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "neuro.doriclenses.com",
          "sourceLabel": "Doric original capped Connectorized Laser Diode Module photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 23,809-byte original OEM component JPEG and exact accompanying technical record"
        },
        "sourceUrl": "https://neuro.doriclenses.com/products/cldm",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Doric Connectorized Laser Diode Module and Driver User Manual",
        "publisher": "Doric Lenses",
        "url": "https://doriclenses.com/downloads/UserManual/UserManual_LD_Light_Source_V1.2.4.pdf",
        "scope": "Original complete shared manufacturer manual covering CLDM and the 1-, 2- and 4-channel LDMD versions separately. It is evidence for the capped physical components, not permission or a simulated procedure to energize them.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "single-channel-and-CLDM-in-shared-manual",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "doriclenses.com",
          "sourceLabel": "Doric Connectorized Laser Diode Module and Driver User Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 12,463,825-byte OEM PDF; printed v1.2.4 cover and Figure 2.2 individual driver variants independently verified. Earlier v1.2.3 URL 404."
        },
        "sourceUrl": "https://neuro.doriclenses.com/pages/user-manuals",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Version 1.2.4"
      },
      {
        "title": "Doric Connectorized Laser Diode Modules original hardware reference",
        "publisher": "Doric Lenses",
        "url": "https://neuro.doriclenses.com/products/cldm",
        "scope": "Exact official CLDM physical specifications and relationship to the separate LDMD housing. No individual wavelength or operating procedure attributed to the exhibit.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "CLDM-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "neuro.doriclenses.com",
          "sourceLabel": "Doric Connectorized Laser Diode Modules original hardware reference",
          "checked": "2026-12-02",
          "delivery": "Active exact public OEM model product page, separately describes driver family"
        },
        "sourceUrl": "https://neuro.doriclenses.com/products/cldm",
        "kind": "manufacturer-technical-reference",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Two capped components shown. Real original source only, no emissions, real status, settings or reproduction permission claimed."
  },
  "11-04": {
    "model": "Doric NC500 + integrated fluorescence mini cube",
    "photos": [
      {
        "title": "Doric Neuroscience Console 500 exact manufacturer photograph",
        "publisher": "Doric Lenses",
        "url": "https://neuro.doriclenses.com/cdn/shop/files/DNC500.webp?v=1769698006&width=1225",
        "scope": "Original NC500 console exterior. The pictured unit does not establish an accessory stack or the model of the separately represented mini cube.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "NC500-console-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "neuro.doriclenses.com",
          "sourceLabel": "Doric Neuroscience Console 500 exact manufacturer photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 original 53,467-byte manufacturer image; server delivers JPEG despite URL suffix, exact console independently confirmed"
        },
        "sourceUrl": "https://doriclenses.com/downloads/UserManual/UserManual_NC500_V1.0.0.pdf",
        "imageOrigin": "manufacturer-photograph"
      },
      {
        "title": "Doric Integrated Fluorescence Mini Cube manufacturer family photograph",
        "publisher": "Doric Lenses",
        "url": "https://neuro.doriclenses.com/cdn/shop/files/ILFMC4_a2234272-fc25-4ab7-9605-c45210e909e6.png?v=1757428547",
        "scope": "Genuine family enclosure photo. Exact G3 suffix of this image is not independently proven; the distinct G3 drawing is the source for exact chassis identification.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "iLFMC4-family-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "neuro.doriclenses.com",
          "sourceLabel": "Doric Integrated Fluorescence Mini Cube manufacturer family photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 1,229,894-byte original manufacturer PNG, deliberately scoped to family enclosure"
        },
        "sourceUrl": "https://neuro.doriclenses.com/cdn/shop/files/ILFMC4_a2234272-fc25-4ab7-9605-c45210e909e6.png?v=1757428547",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Doric Neuroscience Console 500 User Manual",
        "publisher": "Doric Lenses",
        "url": "https://doriclenses.com/downloads/UserManual/UserManual_NC500_V1.0.0.pdf",
        "scope": "Original published console handbook, not the separately referenced optical mini cube manual or a verified clinical/experimental workflow.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "console-NC500-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "doriclenses.com",
          "sourceLabel": "Doric Neuroscience Console 500 User Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 11-page 4,958,088-byte OEM PDF; complete cover/title and version checked",
          "pages": 11
        },
        "sourceUrl": "https://doriclenses.com/downloads/UserManual/UserManual_NC500_V1.0.0.pdf",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "Version 1.0.0"
      },
      {
        "title": "Doric iLFMC4-G3 component engineering drawing",
        "publisher": "Doric Lenses",
        "url": "https://www.doriclenses.com/downloads/drawings/Drawing_iLFMC4-G3-GCaMP.pdf",
        "scope": "Original one-sheet manufacturer's drawing B340-1330-001 identifies the separate depicted mini cube variant. It is not a user guide.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "iLFMC4-G3-documentary-drawing",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "doriclenses.com",
          "sourceLabel": "Doric iLFMC4-G3 component engineering drawing",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 98,709-byte actual OEM one-page PDF, printed code and G3 model checked",
          "pages": 1
        },
        "sourceUrl": "https://www.doriclenses.com/downloads/drawings/Drawing_iLFMC4-G3-GCaMP.pdf",
        "kind": "manufacturer-hardware-reference",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "edition": "B340-1330-001"
      }
    ],
    "notes": "NC500 and the mini cube have separate sources and limits. No assumed local reuse right for either."
  },
  "15-01": {
    "model": "David Kopf Instruments Model 940 (documentary outline)",
    "photos": [
      {
        "title": "David Kopf Instruments Model 940 original manufacturer product photograph",
        "publisher": "David Kopf Instruments",
        "url": "https://kopfinstruments.com/app/uploads/2015/03/0940-768x728.jpg",
        "scope": "Exact Model 940 enclosure and digital display console as documented by the manufacturer. This is a dormant exterior, not a model of surgery, physical adaptation or calibration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "Model-940-exterior",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "kopfinstruments.com",
          "sourceLabel": "David Kopf Instruments Model 940 original manufacturer product photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 68,799-byte manufacturer JPEG and exact official named model page"
        },
        "sourceUrl": "https://kopfinstruments.com/product/model-940-small-animal-stereotaxic-instrument-with-digital-display-console/",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "David Kopf Instruments original equipment catalog — Model 940",
        "publisher": "David Kopf Instruments",
        "url": "https://www.agnthos.se/img/cms/Catalogue/kopf.pdf#page=8",
        "scope": "Exact legacy catalog entry for the Model 940 digital configuration. This is dimensional/product provenance, not a training guide, full operator manual, or clinical context.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "Model-940-listed",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "agnthos.se",
          "sourceLabel": "David Kopf Instruments original equipment catalog — Model 940",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 33-page 5,944,725-byte original OEM PDF; exact 940 label in its catalog",
          "pages": 33
        },
        "sourceUrl": "https://kopfinstruments.com/product/model-940-small-animal-stereotaxic-instrument-with-digital-display-console/",
        "kind": "manufacturer-configuration-catalog",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "Agnthos OEM published catalog archive"
      }
    ],
    "notes": "Exact equipment identity and original catalog only. No source-supported surgical procedure or complete operator handbook added."
  },
  "15-05": {
    "model": "Bruker BioSpec 70/30 USR V2 (30 cm bare-bore reference)",
    "photos": [
      {
        "title": "University of Palermo installed Bruker BioSpec 70/30 USR photograph",
        "publisher": "University of Palermo ATEN Center",
        "url": "https://www.unipa.it/servizi/atencenter/.content/immagini/_FFL4302.jpg",
        "scope": "Real installed BioSpec 70/30 USR used for family exterior corroboration. The original instrument listing does not independently identify the V2 magnet/insert and 30 cm bare-bore state of this frame.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "V2-or-bare-bore-unestablished",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "unipa.it",
          "sourceLabel": "University of Palermo installed Bruker BioSpec 70/30 USR photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 268,394-byte facility JPEG and same-institution equipment instrument identity"
        },
        "sourceUrl": "https://www.unipa.it/servizi/atencenter/.content/documenti/documenti/Allegato_2_-_schede_laboratori.pdf#page=5",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Dana-Farber Lurie Family Imaging Center BioSpec 7T facility reference",
        "publisher": "Dana-Farber Cancer Institute Lurie Family Imaging Center",
        "url": "https://lfic.dfci.harvard.edu/facilities/biospec-7t",
        "scope": "Original facility equipment record explicitly names its Bruker USR70/30 with 30 cm bore. It is not an authenticated original Bruker V020 site-planning or operator book, nor a characterization of the precise scanned unit.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "USR70-30-research-installation",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "lfic.dfci.harvard.edu",
          "sourceLabel": "Dana-Farber Lurie Family Imaging Center BioSpec 7T facility reference",
          "checked": "2026-12-02",
          "delivery": "Active institutional instrument page with exact USR70/30 naming and independently described bore, not version-specific guide"
        },
        "sourceUrl": "https://lfic.dfci.harvard.edu/facilities/biospec-7t",
        "kind": "facility-web-guide",
        "publisherRole": "facility",
        "completePublication": false
      }
    ],
    "notes": "Original Bruker USR_2_V020 is identified as site planning, not operator documentation. No authoritative direct delivery or permission was verified for it. Do not use an unverified mirror or clinical inference."
  },
  "15-06": {
    "model": "Bruker SkyScan 1276",
    "photos": [
      {
        "title": "Mayo Clinic X-Ray Imaging Core installed Bruker SkyScan 1276 photograph",
        "publisher": "Mayo Clinic X-Ray Imaging Core",
        "url": "https://www.mayo.edu/-/media/kcms/gbs/research/images/2026/05/21/22/04/x-ray-imaging-core-632x264-1276.jpg",
        "scope": "Exact named SkyScan 1276 model in the original facility photo. The caption does not independently specify the CMOS detector generation of the pictured unit.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "1276-case-detector-unspecified",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "mayo.edu",
          "sourceLabel": "Mayo Clinic X-Ray Imaging Core installed Bruker SkyScan 1276 photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 125,980-byte institution JPEG; public facility doc labels it a Bruker SkyScan 1276 scanner"
        },
        "sourceUrl": "https://www.mayo.edu/research/core-resources/x-ray-imaging-core/facilities-equipment/micro-ct-scanning",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Bruker SKYSCAN 1276 CMOS Edition original brochure",
        "publisher": "Bruker",
        "url": "https://bcf.technion.ac.il/wp-content/uploads/2024/04/ima-iv-SKYSCAN-1276-brochure.pdf",
        "scope": "Original 1276 CMOS Edition technical brochure. Exact named detector in the engineering publication does not establish the specific detector in another facility photograph, or scanner acquisition capability in the inert exhibit.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "1276-CMOS-product-reference",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "bcf.technion.ac.il",
          "sourceLabel": "Bruker SKYSCAN 1276 CMOS Edition original brochure",
          "checked": "2026-12-02",
          "delivery": "Actual eight-page manufacturer original PDF opened and explicit CMOS Edition title/technical pages checked",
          "pages": 8
        },
        "sourceUrl": "https://bcf.technion.ac.il/wp-content/uploads/2024/04/ima-iv-SKYSCAN-1276-brochure.pdf",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "Technion Biological Core Facilities"
      }
    ],
    "notes": "The original datasheet is not a full owner guide, and external availability is not asset-license clearance."
  },
  "15-07": {
    "model": "FUJIFILM VisualSonics Vevo 3100 (legacy LAZR-X console exterior)",
    "photos": [
      {
        "title": "FUJIFILM VisualSonics original legacy Vevo LAZR-X console photograph",
        "publisher": "FUJIFILM VisualSonics",
        "url": "https://www.visualsonics.com/sites/default/files/Vevo%20LAZR-X%20by%20FUJIFILM%20VisualSonics.pdf#page=1",
        "scope": "Original legacy LAZR-X product photograph, with a visible Vevo 3100 marking on the originating instrument. Different from the later F2 LAZR-X20 and ordinary modern console imagery.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "legacy-LAZR-X-with-3100-console",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "visualsonics.com",
          "sourceLabel": "FUJIFILM VisualSonics original legacy Vevo LAZR-X console photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual manufacturer PDF and visible Vevo 3100 front marking in the titled legacy LAZR-X photograph"
        },
        "sourceUrl": "https://www.visualsonics.com/sites/default/files/Vevo%20LAZR-X%20by%20FUJIFILM%20VisualSonics.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "FUJIFILM VisualSonics Vevo LAZR-X original product brochure",
        "publisher": "FUJIFILM VisualSonics",
        "url": "https://www.visualsonics.com/sites/default/files/Vevo%20LAZR-X%20by%20FUJIFILM%20VisualSonics.pdf",
        "scope": "Official original legacy platform brochure, not an operator or laser work authorization. A separate full Vevo user book was identified by edition but not confirmed as continuously deliverable from an authorized source.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "legacy-LAZR-X-hardware",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "visualsonics.com",
          "sourceLabel": "FUJIFILM VisualSonics Vevo LAZR-X original product brochure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 real manufacturer 8,578,924-byte PDF; printed Vevo LAZR-X scope checked independently of latest manufacturer product"
        },
        "sourceUrl": "https://www.visualsonics.com/sites/default/files/Vevo%20LAZR-X%20by%20FUJIFILM%20VisualSonics.pdf",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Original Vevo manual 51224-03 Rev. 1.4 names both 3100 and LAZR-X, but the institutional archive returned HTTP 403. No unverified current copy, no claim of any acoustic/laser hardware functions."
  },
  "15-08": {
    "model": "Iconeus One",
    "photos": [
      {
        "title": "Augusta University Iconeus One installed equipment photograph",
        "publisher": "Augusta University Small Animal Behavior Core",
        "url": "https://www.augusta.edu/research/core/sabc/images/iconeus-one.jpg",
        "scope": "Source facility photograph of the named Iconeus One cart. The figure does not independently establish the dimensions or model of every attached probe, upper module or accessory.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "cart-reference-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "augusta.edu",
          "sourceLabel": "Augusta University Iconeus One installed equipment photograph",
          "checked": "2026-12-02",
          "delivery": "Public institution image opened; exact machine independently described by its manufacturer"
        },
        "sourceUrl": "https://www.augusta.edu/research/core/sabc/images/iconeus-one.jpg",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Iconeus One original manufacturer hardware overview",
        "publisher": "Iconeus",
        "url": "https://iconeus.com/products/iconeus-one/",
        "scope": "Exact manufacturer model overview and components, not a full operator book. This reference does not represent recorded imaging or the scientific use of the cart.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "iconeus.com",
          "sourceLabel": "Iconeus One original manufacturer hardware overview",
          "checked": "2026-12-02",
          "delivery": "Active exact publisher model and hardware overview. Independent brochure resource is a marketing, not owner, publication"
        },
        "sourceUrl": "https://iconeus.com/products/iconeus-one/",
        "kind": "manufacturer-technical-reference",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Open-license credits on example imaging results apply to those figures, not an implied license to the instrument photograph or original manual."
  },
  "15-10": {
    "model": "Bioptigen Envisu C2300",
    "photos": [
      {
        "title": "Leica Envisu C2300 original brochure cover photograph",
        "publisher": "Leica Microsystems",
        "url": "https://premedpharma.hu/wp-content/uploads/2020/03/Envisu_C2300_EBrochure_2017_enpph.pdf#page=1",
        "scope": "The original source explicitly titles the handheld scan head and console as Envisu C2300, not C2200 or distinct EnFocus 2300.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "C2300-exterior-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "premedpharma.hu",
          "sourceLabel": "Leica Envisu C2300 original brochure cover photograph",
          "checked": "2026-12-02",
          "delivery": "Actual ten-page original OEM brochure served from manufacturer-distributor archive; exact model on cover and independent FDA identification"
        },
        "sourceUrl": "https://premedpharma.hu/wp-content/uploads/2020/03/Envisu_C2300_EBrochure_2017_enpph.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Leica Envisu C2300 original equipment brochure",
        "publisher": "Leica Microsystems",
        "url": "https://premedpharma.hu/wp-content/uploads/2020/03/Envisu_C2300_EBrochure_2017_enpph.pdf",
        "scope": "Original exact-model commercial configuration and enclosure document, not an operating/clinical hardware user manual or a regulatory/clinical claim for the simulation.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-variants",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "premedpharma.hu",
          "sourceLabel": "Leica Envisu C2300 original equipment brochure",
          "checked": "2026-12-02",
          "delivery": "Genuine ten-page original named Envisu C2300 distributor-hosted brochure opened; exact origin and model checked",
          "pages": 10
        },
        "sourceUrl": "https://premedpharma.hu/wp-content/uploads/2020/03/Envisu_C2300_EBrochure_2017_enpph.pdf",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "Premed Pharma distributor publication archive"
      }
    ],
    "notes": "A genuine proprietary Envisu C-series hardware user manual is known to list C2300, but an open authoritative direct copy was not verified. FDA K120057 explicitly distinguishes C2200 and C2300; government custody is not a license to copy manufacturer materials."
  },
  "16-01": {
    "model": "Newport or TMC optical table (configuration pending)",
    "photos": [
      {
        "title": "Newport RS2000 optical tabletop manufacturer family photograph",
        "publisher": "Newport (MKS Instruments)",
        "url": "https://api.p1.mks.com/medias/sys_master/DefaultCelumAssetsFolder/h5b/h57/9902425505822/VC-RS2000_800w/VC-RS2000-800w.jpg",
        "scope": "Actual original RS2000 tabletop family view. Exact M-RS2000-46-8 product SKU demonstrated by the supporting product page, not inferred from this generic photo.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "RS2000-top-family-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "api.p1.mks.com",
          "sourceLabel": "Newport RS2000 optical tabletop manufacturer family photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 21,850-byte OEM JPEG; distinct exact tabletop product SKU page"
        },
        "sourceUrl": "https://www.newport.com/p/M-RS2000-46-8",
        "imageOrigin": "manufacturer-photograph"
      },
      {
        "title": "Newport S-2000 isolator group original manufacturer photograph",
        "publisher": "Newport (MKS Instruments)",
        "url": "https://api.p1.mks.com/medias/sys_master/DefaultCelumAssetsFolder/he9/hae/9902450311198/S-2000_black-4pkS_800w/S-2000-black-4pkS-800w.jpg",
        "scope": "Real S-2000 quartet family photo. The exact S-2000A-428 order option and materials are separate from what can be confirmed from physical appearance.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "S-2000-leg-family-only",
        "rights": "Link only. Permission to copy, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "api.p1.mks.com",
          "sourceLabel": "Newport S-2000 isolator group original manufacturer photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 44,069-byte OEM JPEG and independent exact part product record"
        },
        "sourceUrl": "https://www.newport.com/p/S-2000A-428",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Newport S-2000 Vibration Isolators and Optical Table Installation Manual",
        "publisher": "Newport (MKS Instruments)",
        "url": "https://api.p1.mks.com/medias/sys_master/npresources/h60/h66/9954526920734/S-2000%20Vibration%20Isolators%20and%20Optical%20Table%20Installation%20Manual/S-2000-Vibration-Isolators-and-Optical-Table-Installation-Manual.pdf",
        "scope": "Genuine complete shared hardware installation manual for the selected Newport tabletop-and-isolator reference. Not a statement about the original pending inventory, nor an inert classroom simulation certifying pressure, floor or isolation setup.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "S-2000-reference-hardware",
        "rights": "Link only. Publisher copyright and reproduction restrictions remain in force.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "api.p1.mks.com",
          "sourceLabel": "Newport S-2000 Vibration Isolators and Optical Table Installation Manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 actual 25-page 1,785,124-byte OEM installation PDF; part/revision/cover checked",
          "pages": 25
        },
        "sourceUrl": "https://www.newport.com/p/S-2000A-428",
        "kind": "manufacturer-hardware-reference",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "edition": "90030352 Rev. D; © 2023"
      }
    ],
    "notes": "Selected modeled reference is Newport M-RS2000-46-8 and S-2000A-428, not an asserted TMC item or final purchasing configuration."
  },
  "06-02": {
    "model": "CELLINK BIO X6 Gen 3 (closed exterior)",
    "photos": [
      {
        "title": "CELLINK BIO X6 product exterior on the Gen 3 page",
        "publisher": "CELLINK",
        "url": "https://www.cellink.com/wp-content/uploads/2022/04/BIO-X6.jpg",
        "scope": "This is the exterior image CELLINK uses for BIO X6 on its exact Gen 3 page. The image by itself does not establish the photographed serial, first publication date for this generation, or a particular installed printhead set.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "BIO-X6-brochure-exterior-only",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cellink.com",
          "sourceLabel": "CELLINK BIO X6 product exterior on the Gen 3 page",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 69,484-byte JPEG; manufacturer Gen 3 model page points to responsive sizes of this same image"
        },
        "sourceUrl": "https://www.cellink.com/bioprinting/bio-x6-3d-bioprinter/",
        "imageOrigin": "manufacturer-reference-image"
      }
    ],
    "handbooks": [
      {
        "title": "CELLINK BIO X Series Gen 3 brochure, BIO X6 selection",
        "publisher": "CELLINK",
        "url": "https://www.cellink.com/wp-content/uploads/2025/05/BIO-X-Series-Brochure_31.03.25_DIGITAL.pdf#page=12",
        "scope": "The original Gen 3 series brochure covers both BIO X and BIO X6 and presents them separately. The exact model appears in the technical-reference portion. Not a user manual or an instruction to operate the sealed exhibit.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "Gen-3-BIO-X6-specific-entry",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cellink.com",
          "sourceLabel": "CELLINK BIO X Series Gen 3 brochure, BIO X6 selection",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 11,926,380-byte application/pdf via HEAD; indexed OEM cover specifies Gen 3 and p.12 contains separate BIO X6 column; web-text view may show an edge challenge"
        },
        "sourceUrl": "https://www.cellink.com/wp-content/uploads/2025/05/BIO-X-Series-Brochure_31.03.25_DIGITAL.pdf",
        "edition": "2025 Gen 3 brochure",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Original full public user handbook not established. Do not substitute the earlier BIO X6 brochure for this generation. Manufacturer exterior media supplies no serial-level evidence or redistribution permission."
  },
  "06-03": {
    "model": "CELLINK LUMEN X Gen 3",
    "photos": [
      {
        "title": "CELLINK LUMEN X Gen 3 exterior product image",
        "publisher": "CELLINK",
        "url": "https://www.cellink.com/wp-content/uploads/2023/05/Lumen-X-Gen-3-Product-Photo.png",
        "scope": "Manufacturer product image for the exact named Gen 3; a product view rather than evidence of a particular facility installation or accessible internals.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-Gen-3-exterior",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cellink.com",
          "sourceLabel": "CELLINK LUMEN X Gen 3 exterior product image",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 674,299-byte PNG; original Gen 3 brochure cover and model page independently identify the selected body"
        },
        "sourceUrl": "https://www.cellink.com/product/lumen-x/",
        "imageOrigin": "manufacturer-reference-image"
      }
    ],
    "handbooks": [
      {
        "title": "CELLINK LUMEN X Gen 3 original brochure",
        "publisher": "CELLINK",
        "url": "https://www.cellink.com/wp-content/uploads/2022/03/LUMEN-X_Gen-3_Brochure.pdf",
        "scope": "The cover identifies the third generation. This is the manufacturer product brochure, not the owner handbook, a recipe, or a virtual print setup.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "exact-Gen-3-family-options",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cellink.com",
          "sourceLabel": "CELLINK LUMEN X Gen 3 original brochure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 ten-page 601,483-byte official PDF; cover and distinct Gen 3 launch cross-checked",
          "pages": 10
        },
        "sourceUrl": "https://www.cellink.com/product/lumen-x/",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "No verified complete original public Gen 3 operating book. Not interchangeable with a legacy Lumen X facility guide."
  },
  "07-04": {
    "model": "CellCyte2",
    "photos": [
      {
        "title": "Discover Echo Cellcyte Gen 2 historic exterior photograph",
        "publisher": "Discover Echo",
        "url": "https://quote.discover-echo.com/img/CCG2_web.jpg",
        "scope": "Historic official Gen 2 product exterior used by the revised station. It is not evidence of Gen 3, the reference desk, or a particular fluorescence-channel configuration.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "historical-Gen-2-exterior",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "quote.discover-echo.com",
          "sourceLabel": "Discover Echo Cellcyte Gen 2 historic exterior photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 47,236-byte JPEG on manufacturer quote host; original author-branded APAC publication confirms legacy designation"
        },
        "sourceUrl": "https://www.chayon.co.kr/wp-content/uploads/2022/03/Cellcyte-Gen-2-no-price.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Discover Echo Cellcyte Gen 2 APAC product brochure",
        "publisher": "Discover Echo",
        "url": "https://www.chayon.co.kr/wp-content/uploads/2022/03/Cellcyte-Gen-2-no-price.pdf",
        "scope": "Original Gen 2 two-page OEM publication kept by a distributor. It distinguishes the legacy equipment but is not an owner/operator manual.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "legacy-Gen-2-model-options",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "chayon.co.kr",
          "sourceLabel": "Discover Echo Cellcyte Gen 2 APAC product brochure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 two-page 1,336,836-byte OEM-branded PDF; title and internal model attribution confirmed",
          "pages": 2
        },
        "sourceUrl": "https://www.chayon.co.kr/wp-content/uploads/2022/03/Cellcyte-Gen-2-no-price.pdf",
        "edition": "Cellcyte Gen 2 APAC",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false,
        "custodian": "Chayon Biotechnology archive"
      }
    ],
    "notes": "Stable register text is CellCyte2; the modeled selection is historic ECHO Cellcyte Gen 2. The original manufacturer /cellcytegen2 product-page path now redirects to Cellcyte 3, so do not use that path as proof of a Gen 2 manual or photo identity."
  },
  "07-05": {
    "model": "Sartorius Incucyte S3 (closed exterior)",
    "photos": [
      {
        "title": "Sartorius Incucyte S3 closed microscope and controller, photographed pair",
        "publisher": "Boston Industries",
        "url": "https://www.bostonind.com/image/cache/catalog/products_2024/SKU-57146-%281%29-800x600w.jpg.webp",
        "scope": "Seller-photographed actual S3 microscope and separate controller, with both housings visible. The pictured lot is a visual reference, not the serial or installed optical-module inventory of our virtual specimen.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "S3-paired-enclosure-only",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "bostonind.com",
          "sourceLabel": "Sartorius Incucyte S3 closed microscope and controller, photographed pair",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 18,898-byte WebP from identified equipment photographer; named lot plus manufacturer S3 sheet verify body and separate controller"
        },
        "sourceUrl": "https://www.bostonind.com/sartorius-essen-incucyte-s3-live-cell-imaging-and-analysis-system-w-g-r-optical-module-unit-4-1",
        "imageOrigin": "distributor-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Sartorius Incucyte Live-Cell Analysis Systems User Manual, including S3",
        "publisher": "Sartorius BioAnalytic Instruments",
        "url": "https://www.sartorius.com/download/1087348/incucyte-live-cell-analysis-systems-user-manual-en-l-8000-04-1--data.pdf",
        "scope": "Full publisher-hosted original shared manual whose cover specifically lists S3 alongside SX5 and SX1. Shared software disclosures do not establish the options or software installed on the virtual exterior.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "S3-shared-manual",
        "rights": "Link only. The publisher explicitly bars copying, distribution or reproduction without written permission.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "sartorius.com",
          "sourceLabel": "Sartorius Incucyte Live-Cell Analysis Systems User Manual, including S3",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 268-page 4,320,682-byte publisher PDF; release identity and express no-copy notice on PDF p.3",
          "pages": 268
        },
        "sourceUrl": "https://www.sartorius.com/download/1087348/incucyte-live-cell-analysis-systems-user-manual-en-l-8000-04-1--data.pdf",
        "edition": "8000-0499-J00 / Incucyte-UG-012, Final, 2023",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true
      },
      {
        "title": "Sartorius Incucyte S3 technical specification sheet",
        "publisher": "Sartorius",
        "url": "https://www.sartorius.com/download/930502/incucyte-s3-technical-specification-sheet-8000-0527-c00-en-s-1--data.pdf",
        "scope": "S3 model-specific technical data distinguishing the separate microscope and controller. This is not the operator manual and does not resolve installed accessories.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "S3-microscope-and-controller",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "sartorius.com",
          "sourceLabel": "Sartorius Incucyte S3 technical specification sheet",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 two-page 670,328-byte OEM specification PDF; exact S3 cover",
          "pages": 2
        },
        "sourceUrl": "https://www.sartorius.com/download/930502/incucyte-s3-technical-specification-sheet-8000-0527-c00-en-s-1--data.pdf",
        "edition": "8000-0527-C00",
        "kind": "manufacturer-datasheet",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Do not call older university or software help guides the complete manufacturer manual. The S3-inclusive OEM original, not third-party uploaded copies marked proprietary, is the source here."
  },
  "07-08": {
    "model": "Miltenyi gentleMACS Octo Dissociator with heaters",
    "photos": [
      {
        "title": "Legacy Miltenyi gentleMACS Octo Dissociator with Heaters 130-096-427 exterior",
        "publisher": "BioLabTek",
        "url": "https://biolabtek.com/cdn/shop/files/9116131.jpg",
        "scope": "Actual distributor product photograph of the orange/yellow legacy hardware listed as 130-096-427. Fitted disposable items and the station’s invented blanking panels are not asserted to match.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "legacy-130-096-427-case",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "biolabtek.com",
          "sourceLabel": "Legacy Miltenyi gentleMACS Octo Dissociator with Heaters 130-096-427 exterior",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 156,164-byte JPEG and exact distributor stock-code page; same case identity checked in the original handbook and the Rockefeller facility record"
        },
        "sourceUrl": "https://biolabtek.com/products/miltenyi-biotec-gentlemacs-octo-dissociator-heaters",
        "imageOrigin": "distributor-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Miltenyi gentleMACS Octo Dissociator with Heaters legacy user manual",
        "publisher": "Miltenyi Biotec",
        "url": "https://static.miltenyibiotec.com/asset/150655405641/document_7fa91u27gd13d2m7mof388q82a?content-disposition=inline",
        "scope": "Complete original manufacturer equipment handbook whose equipment section identifies legacy 130-096-427, not the later variant. External model documentation only, not a simulation of live sample processing or a validated workflow.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "legacy-130-096-427",
        "rights": "Link only. The identified publisher reserves reproduction rights; no copy or embed is authorized by this record.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "static.miltenyibiotec.com",
          "sourceLabel": "Miltenyi gentleMACS Octo Dissociator with Heaters legacy user manual",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 14,566,631-byte manufacturer PDF; title, stock-code entry and back printed document number read; supports legacy model rather than current family alone"
        },
        "sourceUrl": "https://static.miltenyibiotec.com/asset/150655405641/document_7fa91u27gd13d2m7mof388q82a?content-disposition=inline",
        "edition": "140-004-386.06, ©2022; OEM asset IM0008540",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true
      }
    ],
    "notes": "No live sample, heating program, reagent, or throughput exercise is supplied. No rights were found to use the seller image or the manual pages locally."
  },
  "07-09": {
    "model": "Lonza 4D-Nucleofector Core and X units",
    "photos": [
      {
        "title": "Lonza 4D-Nucleofector second-generation Core Unit AAF-1003B exterior",
        "publisher": "Lonza",
        "url": "https://bioscience.lonza.com/lonza_bs/CH/en/Transfection/p/000000000000276885/4D-Nucleofector-Core-Unit",
        "scope": "Exterior on the exact Core Unit OEM product page; one upper module only. Other parts and settings are not inferred from the photo.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "AAF-1003B-core-only",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "bioscience.lonza.com",
          "sourceLabel": "Lonza 4D-Nucleofector second-generation Core Unit AAF-1003B exterior",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 OEM product page; catalogue AAF-1003B validated from heading, crossed with explicit second-generation variant C matrix"
        },
        "sourceUrl": "https://bioscience.lonza.com/lonza_bs/CH/en/Transfection/p/000000000000276885/4D-Nucleofector-Core-Unit",
        "imageOrigin": "manufacturer-reference-image"
      },
      {
        "title": "Lonza 4D-Nucleofector second-generation X Unit AAF-1003X exterior",
        "publisher": "Lonza",
        "url": "https://bioscience.lonza.com/lonza_bs/CH/en/Transfection/p/000000000000276883/4D-Nucleofector-X-Unit",
        "scope": "Exterior on the exact functional X Unit product page; one module only. This is not the Y, LV, or 96-well accessory.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "AAF-1003X-X-only",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "bioscience.lonza.com",
          "sourceLabel": "Lonza 4D-Nucleofector second-generation X Unit AAF-1003X exterior",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 OEM page; catalogue AAF-1003X and pairing to AAF-1003B validated separately"
        },
        "sourceUrl": "https://bioscience.lonza.com/lonza_bs/CH/en/Transfection/p/000000000000276883/4D-Nucleofector-X-Unit",
        "imageOrigin": "manufacturer-reference-image"
      }
    ],
    "handbooks": [
      {
        "title": "Lonza 4D-Nucleofector X and 96-well transport hardware note",
        "publisher": "Lonza",
        "url": "https://bioscience.lonza.com/lonza_bs/CH/en/download/product/asset/39738",
        "scope": "Original separately published transport note linked from the exact X Unit page, applied here only as a documentary pointer to model-family hardware. Not the Core plus X operating handbook, not a genetic-engineering setup, and not a virtual procedure.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "X-unit-transport-note-only",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "bioscience.lonza.com",
          "sourceLabel": "Lonza 4D-Nucleofector X and 96-well transport hardware note",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 three-page 1,018,065-byte OEM PDF; images explicitly label X and separate 96-well module",
          "pages": 3
        },
        "sourceUrl": "https://bioscience.lonza.com/lonza_bs/CH/en/Transfection/p/000000000000276883/4D-Nucleofector-X-Unit",
        "kind": "manufacturer-hardware-reference",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "The revised display selects AAF-1003B above AAF-1003X, not the older AAF-1002 pair. No experimental program or combined operator handbook is curated for this sealed display."
  },
  "07-10": {
    "model": "BD FACSAria II (candidate)",
    "photos": [
      {
        "title": "UC Merced BD FACSAria II housing photograph",
        "publisher": "UC Merced Stem Cell Instrumentation Facility",
        "url": "https://scif.ucmerced.edu/sites/scif.ucmerced.edu/files/images/aria2.jpg",
        "scope": "Real facility-published photograph of the II exterior used in the revised model. A locally configured detector or accessory package is not established by the photograph.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "model-II-housing-only",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "scif.ucmerced.edu",
          "sourceLabel": "UC Merced BD FACSAria II housing photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 750,783-byte facility JPEG; image served and examined with exact II hardware corroborated by manufacturer user guide and Rockefeller facility archive"
        },
        "sourceUrl": "https://scif.ucmerced.edu/sites/scif.ucmerced.edu/files/images/aria2.jpg",
        "imageOrigin": "facility-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "BD FACSAria II User’s Guide",
        "publisher": "BD Biosciences",
        "url": "https://www.bdbiosciences.com/content/dam/bdb/marketing-documents/BD_FACSAria_II_User_Guide.pdf",
        "scope": "Complete original BD guide for FACSAria II, explicitly distinguished from FACSAria III and not a claim about the pictured instrument’s local configuration. Documentary access only, not a sorting or biological workflow.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "II-original-guide-not-optics-configuration",
        "rights": "Link only. The publisher explicitly bars copying, distribution or reproduction without written permission.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "bdbiosciences.com",
          "sourceLabel": "BD FACSAria II User’s Guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 20,128,860-byte OEM PDF; exact cover, revision page, original reproduction restriction, and final numbered index confirmed"
        },
        "sourceUrl": "https://www.bdbiosciences.com/content/dam/bdb/marketing-documents/BD_FACSAria_II_User_Guide.pdf",
        "edition": "Part No. 644832 Revision A, March 2009",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true
      }
    ],
    "notes": "Not a proxy for FACSAria III or II+. Facility photograph not licensed for redisplay; the virtual cabinet remains a documentary exterior."
  },
  "07-12": {
    "model": "Applied Biosystems QuantStudio 3",
    "photos": [
      {
        "title": "Applied Biosystems QuantStudio 3 exterior, A28137 product listing",
        "publisher": "Applied Biosystems / Thermo Fisher Scientific",
        "url": "https://www.thermofisher.com/TFS-Assets/LSG/product-images/QuantStudio-3-right-650x635.jpg-650.jpg",
        "scope": "Exact QuantStudio 3 product image paired with the A28137 96-well 0.2 mL model page. A nonvisible block cannot be identified from the shared exterior alone.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "A28137-catalogue-exterior",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "thermofisher.com",
          "sourceLabel": "Applied Biosystems QuantStudio 3 exterior, A28137 product listing",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 34,430-byte JPEG; exact model and selected SKU proven by separate manufacturer product-page heading"
        },
        "sourceUrl": "https://www.thermofisher.com/order/catalog/product/A28137",
        "imageOrigin": "manufacturer-reference-image"
      }
    ],
    "handbooks": [
      {
        "title": "Applied Biosystems QuantStudio 3 and 5 Installation, Use, and Maintenance Guide",
        "publisher": "Applied Biosystems / Thermo Fisher Scientific",
        "url": "https://documents.thermofisher.com/TFS-Assets/LSG/manuals/MAN0010407_QuantStudio3_5_InstallUseMaint_UG.pdf",
        "scope": "Full original OEM publication explicitly including the QuantStudio 3. The cover identifies the edition for the reference only; it does not establish installed firmware, an assay, or diagnostic authorization.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "shared-3-and-5-publication",
        "rights": "Link only. The identified publisher reserves reproduction rights; no copy or embed is authorized by this record.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "documents.thermofisher.com",
          "sourceLabel": "Applied Biosystems QuantStudio 3 and 5 Installation, Use, and Maintenance Guide",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 138-page 2,932,089-byte OEM PDF; revision G and date confirmed on first two pages; similarly named underscored URL is the older D.0",
          "pages": 138
        },
        "sourceUrl": "https://documents.thermofisher.com/TFS-Assets/LSG/manuals/MAN0010407_QuantStudio3_5_InstallUseMaint_UG.pdf",
        "edition": "MAN0010407 Rev G, firmware v1.6, 2 October 2025",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true
      }
    ],
    "notes": "A28137 is the documented exterior reference. The model alone does not establish nonvisible thermal-block variant. This is not an amplification protocol or clinical-use feature."
  },
  "07-15": {
    "model": "Synthecon rotary cell culture system (vessel variant pending)",
    "photos": [
      {
        "title": "Synthecon RCCS-4D manufacturer product photograph",
        "publisher": "Synthecon, Inc.",
        "url": "https://static.wixstatic.com/media/0a77ca_6b2aae0f701446d4b6e7eb5bae97be8c~mv2.jpg",
        "scope": "Original seller-displayed model photo attached to the OEM RCCS-4D page. The selection is the drive-base exterior; no vessel or bench inventory is inferred.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "RCCS-4D-drive-base-exterior",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "static.wixstatic.com",
          "sourceLabel": "Synthecon RCCS-4D manufacturer product photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 1,061,075-byte OEM CDN JPEG; linked as first image in the exact model page"
        },
        "sourceUrl": "https://www.synthecon.com/copy-of-products-1/disposable-vessel-systems-rccs-4d",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Synthecon RCCS-4D original hardware specification back sheet",
        "publisher": "Synthecon, Inc.",
        "url": "https://www.synthecon.com/_files/ugd/0a77ca_dbd690354ebf404f9f17a5ed0db9cd79.pdf",
        "scope": "OEM hardware dimension sheet explicitly headed RCCS-4D. It is not an operation manual, and the revised model selects only the exterior. The accessory inventory remains unresolved where the source body and its footer conflict.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "RCCS-4D-base-only",
        "rights": "Link only. The identified publisher reserves reproduction rights; no copy or embed is authorized by this record.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "synthecon.com",
          "sourceLabel": "Synthecon RCCS-4D original hardware specification back sheet",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 single-page 1,707,674-byte OEM PDF; title, separate base and source tooling caveat verified",
          "pages": 1
        },
        "sourceUrl": "https://www.synthecon.com/copy-of-products-1/disposable-vessel-systems-rccs-4d",
        "kind": "manufacturer-datasheet",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Manufacturer site lists a bundled operation manual, but the generic public RCCS user guide does not positively identify RCCS-4D. No complete exact operating manual or vessel choice is asserted. Model is the selected documentary base, not proof of a perfusion configuration."
  },
  "15-03": {
    "model": "Noldus CatWalk XT 10.7",
    "photos": [
      {
        "title": "Noldus CatWalk XT walkway family photograph",
        "publisher": "Noldus Information Technology",
        "url": "https://mescalero.noldus.com/storage/images/catwalk-xt-hardware-20240412163951.webp",
        "scope": "Actual manufacturer CatWalk XT family photo used for the exterior; the visible housing cannot prove installed software version 10.7.",
        "render": "link-only",
        "modelCoverage": "family-model",
        "configurationCoverage": "CatWalk-XT-hardware-family-only",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "mescalero.noldus.com",
          "sourceLabel": "Noldus CatWalk XT walkway family photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 45,416-byte OEM WebP; stable version-specific hardware comparison is separate"
        },
        "sourceUrl": "https://noldus.com/shared/resources/book/noldus-product-documentation/chapter/catwalk-xt/page/catwalk-xt-107-technical-specifications",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Noldus CatWalk XT 10.7 archived technical specifications",
        "publisher": "Noldus Information Technology",
        "url": "https://info.noldus.com/hubfs/NoldusCare%20promotion%202023/Technical%20specs%20-%20CW%20XT%2010.7.pdf",
        "scope": "Version-anchored manufacturer hardware and software data as corroborated by the dedicated 10.7 knowledge base. Neither this nor the unversioned download is a full 10.7 operator handbook.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "version-10.7-specific-distribution",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "info.noldus.com",
          "sourceLabel": "Noldus CatWalk XT 10.7 archived technical specifications",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 nine-page 197,930-byte first-party PDF; first printed heading says XT10, the release-pinned source path and separate exact 10.7 OEM article identify 10.7",
          "pages": 9
        },
        "sourceUrl": "https://noldus.com/shared/resources/book/noldus-product-documentation/chapter/catwalk-xt/page/catwalk-xt-107-technical-specifications",
        "edition": "XT 10.7 static manufacturer distribution",
        "kind": "manufacturer-datasheet",
        "publisherRole": "manufacturer",
        "completePublication": false
      },
      {
        "title": "Noldus CatWalk XT 10.7 Reference Manual: Introduction (publisher excerpt)",
        "publisher": "Noldus Information Technology",
        "url": "https://noldus.com/shared/resources/book/noldus-product-documentation/chapter/catwalk-xt/page/catwalk-xt-introduction",
        "scope": "A genuine exported introductory chapter. Noldus explicitly attributes it to the XT 10.7 Reference Manual. The remaining full downloadable publication was not established without the software or MyNoldus access.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "version-10.7-introduction-only",
        "rights": "Link only. The identified publisher reserves reproduction rights; no copy or embed is authorized by this record.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "noldus.com",
          "sourceLabel": "Noldus CatWalk XT 10.7 Reference Manual: Introduction (publisher excerpt)",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact version-attributed original chapter as publisher HTML; publisher support independently locates the complete book in application or customer portal"
        },
        "sourceUrl": "https://noldus.com/shared/resources/book/noldus-product-documentation/chapter/catwalk-xt/page/catwalk-xt-introduction",
        "edition": "10.7",
        "kind": "operator-manual-part",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Noldus unversioned tech-specs-catwalk-xt download now serves CatWalk 11; no substituting it for 10.7. The passive VR shell contains no animal or real tracking system."
  },
  "15-04": {
    "model": "Noldus EthoVision XT (candidate)",
    "photos": [
      {
        "title": "Dell P2422H monitor exterior, Dell 210-BBCC gallery",
        "publisher": "Dell Technologies",
        "url": "https://www.dell.com/en-us/shop/dell-24-inch-fhd-computer-monitor-p2422h/apd/210-bbcc/monitors-monitor-accessories",
        "scope": "Exact separate monitor selected for the offline exhibit, with the standard stand on the OEM page. Not a photograph of a proprietary Noldus hardware platform or the authored workstation.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "Dell-P2422H-standard-stand",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "dell.com",
          "sourceLabel": "Dell P2422H monitor exterior, Dell 210-BBCC gallery",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 manufacturer product page, gallery and exact 210-BBCC order identity; maker catalog differentiates without-stand product"
        },
        "sourceUrl": "https://www.dell.com/en-us/shop/dell-24-inch-fhd-computer-monitor-p2422h/apd/210-bbcc/monitors-monitor-accessories",
        "imageOrigin": "manufacturer-reference-image"
      }
    ],
    "handbooks": [
      {
        "title": "Dell P2422H Monitor User’s Guide, original Rev A00",
        "publisher": "Dell Technologies",
        "url": "https://cdn.cs.1worldsync.com/syndication/mediaserverredirect/7669dd849b0a43dcb9bbeae93856fb46/original.pdf",
        "scope": "Original complete multi-model Dell monitor guide listing the exact P2422H display; the separate authored platform remains offline. This is the monitor handbook, never the Noldus tracking instrument or EthoVision software manual.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "Dell-P2422H-monitor-only",
        "rights": "Link only. The identified publisher reserves reproduction rights; no copy or embed is authorized by this record.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "cdn.cs.1worldsync.com",
          "sourceLabel": "Dell P2422H Monitor User’s Guide, original Rev A00",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 75-page 5,698,330-byte Dell-authored PDF via publisher-content distributor; cover and revision checked. Dell support also lists its later 78-page A02, direct endpoint returned 403 from this environment.",
          "pages": 75
        },
        "sourceUrl": "https://www.dell.com/support/product-details/en-us/product/dell-p2422h-monitor/manuals",
        "edition": "Rev A00, May 2021",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true,
        "custodian": "1WorldSync manufacturer-content delivery"
      },
      {
        "title": "Noldus EthoVision XT 17.5 technical specifications",
        "publisher": "Noldus Information Technology",
        "url": "https://noldus.com/download/document/ethovision-xt175-technical-specifications",
        "scope": "Separately scoped genuine tracking-software documentation for reference release 17.5, not the unpowered Dell monitor’s manual or evidence that the virtual desk runs that software.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "software-17.5-documentary-reference-only",
        "rights": "Link only. The identified publisher reserves reproduction rights; no copy or embed is authorized by this record.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "noldus.com",
          "sourceLabel": "Noldus EthoVision XT 17.5 technical specifications",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 exact 11-page Noldus PDF and separately versioned first-party knowledge-base page",
          "pages": 11
        },
        "sourceUrl": "https://noldus.com/shared/resources/book/noldus-white-papers-resources/chapter/ethovision-xt/page/ethovision-xt-175-technical-specifications",
        "edition": "EthoVision XT 17.5",
        "kind": "manufacturer-datasheet",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "No exact EthoVision release is asserted to be installed; Dell monitor and Noldus software are separate source subjects. Noldus places its full original software manual in installed documentation or MyNoldus."
  },
  "15-11": {
    "model": "Diagnosys Espion E3 / ColorDome (candidate)",
    "photos": [
      {
        "title": "Diagnosys Espion E3 D315 console exterior photograph",
        "publisher": "Diagnosys LLC",
        "url": "https://www.diagnosysllc.com/wp-content/uploads/2020/08/2-E3-Console-600x713.png",
        "scope": "Manufacturer photograph of the D315 console-family housing. It does not prove a specific motherboard, regional compliance configuration, optional stand or paired dome variant.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "D315-family-console-enclosure",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "diagnosysllc.com",
          "sourceLabel": "Diagnosys Espion E3 D315 console exterior photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 366,995-byte official PNG; model linkage from original system brochure p.5 and exact D315 manufacturer IFU"
        },
        "sourceUrl": "https://www.diagnosysllc.com/wp-content/uploads/2022/04/Diagnosys-E3-Systems-Brochure-h.pdf",
        "imageOrigin": "manufacturer-photograph"
      },
      {
        "title": "Diagnosys D125 ColorDome head family photograph",
        "publisher": "Diagnosys LLC",
        "url": "https://www.diagnosysllc.com/wp-content/uploads/2019/11/ColorDome-600x480.png",
        "scope": "Manufacturer’s D125 family exterior. The year and optional stand in the picture do not themselves establish the later D125-2N versus 2W option.",
        "render": "link-only",
        "modelCoverage": "family-reference",
        "configurationCoverage": "D125-envelope-variant-unconfirmed",
        "rights": "Link only. Permission to reproduce, cache, embed or redistribute this material was not established.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "diagnosysllc.com",
          "sourceLabel": "Diagnosys D125 ColorDome head family photograph",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 269,714-byte original OEM PNG; separate brochure Rev H expressly identifies 2N ordering option"
        },
        "sourceUrl": "https://www.diagnosysllc.com/wp-content/uploads/2026/02/Diagnosys-ColorDome-Brochure-h.pdf",
        "imageOrigin": "manufacturer-photograph"
      }
    ],
    "handbooks": [
      {
        "title": "Diagnosys E3 and Profile User Guide, including ColorDome family",
        "publisher": "Diagnosys LLC",
        "url": "https://support.diagnosysllc.com/hc/en-us/article_attachments/22086291446420",
        "scope": "Authentic full OEM book addressing the E3 and alternate Profile family. The ColorDome is explicit, but this 2022 edition does not prove applicability to every later 2N accessory configuration. Documentary link only, not instructions for real patient or optical use.",
        "render": "link-only",
        "modelCoverage": "includes-model",
        "configurationCoverage": "E3-and-D125-family-2022-not-later-2N",
        "rights": "Link only. The identified publisher reserves reproduction rights; no copy or embed is authorized by this record.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "support.diagnosysllc.com",
          "sourceLabel": "Diagnosys E3 and Profile User Guide, including ColorDome family",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 publisher support PDF, 89 PDF pages / 88 numbered, 6,624,055 bytes; cover and model sections checked",
          "pages": 89
        },
        "sourceUrl": "https://support.diagnosysllc.com/hc/en-us/article_attachments/22086291446420",
        "edition": "16548 Rev B, ECN 1837, 28 July 2022",
        "kind": "operator-manual",
        "publisherRole": "manufacturer",
        "completePublication": true
      },
      {
        "title": "Diagnosys D315 E3 Instructions for Use, original Rev E",
        "publisher": "Diagnosys LLC",
        "url": "https://support.diagnosysllc.com/hc/en-us/article_attachments/22086263090452",
        "scope": "Separate model-specific four-page original manufacturer IFU, clearly marked D315 and referencing D125 family. A regulatory equipment reference, not the full operating book or proof of later 2N-specific coverage.",
        "render": "link-only",
        "modelCoverage": "exact-model",
        "configurationCoverage": "D315-and-D125-family-IFU",
        "rights": "Link only. The identified publisher reserves reproduction rights; no copy or embed is authorized by this record.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "support.diagnosysllc.com",
          "sourceLabel": "Diagnosys D315 E3 Instructions for Use, original Rev E",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 four-page 2,092,713-byte official support PDF, D315 printed on cover and D125 identified separately",
          "pages": 4
        },
        "sourceUrl": "https://support.diagnosysllc.com/hc/en-us/article_attachments/22086263090452",
        "edition": "16519 Rev E, ECN 1928",
        "kind": "manufacturer-hardware-reference",
        "publisherRole": "manufacturer",
        "completePublication": false
      },
      {
        "title": "Diagnosys ColorDome D125-2N/2W Rev H original configuration brochure",
        "publisher": "Diagnosys LLC",
        "url": "https://www.diagnosysllc.com/wp-content/uploads/2026/02/Diagnosys-ColorDome-Brochure-h.pdf",
        "scope": "This later manufacturer brochure identifies the selected D125-2N order code independently of the older E3 guide. It is a configuration reference, not a clinical handbook.",
        "render": "link-only",
        "modelCoverage": "component-exact",
        "configurationCoverage": "D125-2N-documented-2W-distinct",
        "rights": "Link only. The identified publisher reserves reproduction rights; no copy or embed is authorized by this record.",
        "sourceAudit": {
          "method": "reviewed-primary-publication-or-institutional-custodian",
          "sourceHost": "diagnosysllc.com",
          "sourceLabel": "Diagnosys ColorDome D125-2N/2W Rev H original configuration brochure",
          "checked": "2026-12-02",
          "delivery": "HTTP 200 two-page 2,454,891-byte official PDF; printed Rev H and distinct 2N/2W table inspected, not the similar older Rev G",
          "pages": 2
        },
        "sourceUrl": "https://www.diagnosysllc.com/wp-content/uploads/2026/02/Diagnosys-ColorDome-Brochure-h.pdf",
        "edition": "11879 Rev H, ECN 2416, 11 April 2025",
        "kind": "manufacturer-brochure",
        "publisherRole": "manufacturer",
        "completePublication": false
      }
    ],
    "notes": "Candidate virtual configuration is offline D315 plus D125-2N exterior on a fixed inferred support. Cosmetic references never certify patient compatibility, clinical operation, or optical exposure."
  }
});
export default RECOVERED_LINK_ONLY_REFERENCES;
