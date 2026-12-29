"""Run a centered-probe comparison with the independently installed Python TouchSim.

TouchSim by Hannes Saal and contributors, https://github.com/hsaal/touchsim
Model paper DOI 10.1073/pnas.1704856114. See docs/nerv/touchsim.md.
This harness runs upstream code locally and reports only summary statistics.
"""
from pathlib import Path
import json
import subprocess
import sys

import numpy as np
import touchsim as ts

HERE = Path(__file__).resolve().parent
PAIR = {"FA-I": "RA", "SA-I": "SA1", "FA-II": "PC"}
PIN_MM = 1.68


def summarize(trains, start, stop, frequency):
    """Half-open windows, all units in means, conditional within-unit phase concentration."""
    counts, strengths = [], []
    for train in trains:
        t = np.asarray(train, dtype=float)
        assert np.all(np.diff(t) > 0) and np.isfinite(t).all()
        t = t[(t >= start) & (t < stop)]
        counts.append(len(t))
        if frequency and len(t) >= 10:
            strengths.append(float(np.abs(np.exp(2j*np.pi*t*frequency/1000).mean())))
    n = len(counts)
    assert n
    return dict(n=n, mean=float(np.mean(counts)), hz=float(np.mean(counts)*1000/(stop-start)),
                active=int(np.count_nonzero(counts)), eligible=len(strengths),
                vector=float(np.mean(strengths)) if strengths else None)


def run():
    data = json.loads(subprocess.check_output(["node", str(HERE / "nerv-touchsim.mjs")]))
    assert data["fs"] == 5000 and data["duration"] == 6000
    models = ts.affpop_single_models(noisy=False, delay=False, location=np.array([0., 0.]))
    output = {"version": data["version"], "seed": data["seed"], "conditions": []}
    assert set(models.affclass) == set(PAIR.values())
    for trial in data["trials"]:
        opt = trial["opts"]
        z = np.asarray(trial["trace"], dtype=float)
        assert z.size == 30000 and np.isfinite(z).all()
        probe = ts.Stimulus(trace=z, location=np.array([0., 0.]),
                            fs=float(data["fs"]), pin_radius=PIN_MM)
        # Check the archived revision's one-pin force profile before comparing spikes.
        load = np.asarray(probe._profile).reshape(-1)
        diff = np.abs(load - np.asarray(trial["forceTrace"]))
        assert np.allclose(load, z * .2, rtol=1e-9, atol=1e-10)
        if not opt["freq"]:
            assert diff.max() < 1e-9
        response = models.response(probe)
        # TouchSim spikes are seconds at 5 kHz. Round only numerical noise in sample indices.
        spikes = [np.rint(np.asarray(t) * data["fs"]) * 1000 / data["fs"] for t in response.spikes]
        condition = dict(settings=opt, max_load_difference=float(diff.max()), results=[])
        for name, start, stop in trial["windows"]:
            for label, touch_label in PAIR.items():
                nerv = trial["events"][label]
                touch = [t for t, k in zip(spikes, models.affclass) if k == touch_label]
                a = summarize(nerv, start, stop, opt["freq"])
                b = summarize(touch, start, stop, opt["freq"])
                if opt["scenario"] == "rest":
                    assert a["active"] == b["active"] == 0
                condition["results"].append(dict(window=name, label=label, nerv=a, touchsim=b))
        output["conditions"].append(condition)
    return output


if __name__ == "__main__":
    result = run()
    if "--json" in sys.argv:
        print(json.dumps(result, indent=2))
    else:
        print("Nerve", result["version"], "seed", result["seed"])
        print("Window           Class    Nerve Hz  TouchSim Hz     active / n     phase R (eligible)")
        for block in result["conditions"]:
            for row in block["results"]:
                a, b = row["nerv"], row["touchsim"]
                counts = " vs ".join(f"{u['active']}/{u['n']}" for u in (a, b))
                phase = " vs ".join(f"{u['vector']:.3f} ({u['eligible']})" if u["eligible"] else "—"
                                    for u in (a, b))
                print(f"{row['window']:<16} {row['label']:<6} {a['hz']:>8.3f} {b['hz']:>10.3f} "
                      f"   {counts:<19} {phase}")
            print(f"Max |load difference| {1000*block['max_load_difference']:.4f} mN")
