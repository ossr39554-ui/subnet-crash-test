"""
Precision non-destructive editorial cut + natural voice mastering + semantic timeline
generator for Subnet Crash Test human narration (Phase 07).

Input:  presentation/assets/audio/narration-isolated.wav (local ChatCut AI Voice Isolation)
        (preserves presentation/assets/audio/narration-original.m4a & .mp3 untouched)
Outputs:
  - presentation/assets/audio/narration-edited-raw.wav
  - presentation/assets/audio/narration-cleaned.wav  (broadcast-ready -15 LUFS natural voice)
  - presentation/assets/audio/narration-cleaned.mp3  (compact review/web copy)
  - presentation/src/data/narration-timing.json      (exact semantic scene & anchor map)
"""
import json
import subprocess
import wave
from pathlib import Path
import numpy as np

PRES_DIR = Path(__file__).resolve().parents[1]
AUDIO_DIR = PRES_DIR / "assets" / "audio"
TIMING_JSON = PRES_DIR / "src" / "data" / "narration-timing.json"
SRC_WAV = AUDIO_DIR / "narration-isolated.wav"
SAMPLE_RATE = 48000

# Verified clean editorial cut list from narration-isolated.wav (excluding all 10 stumbles/false starts
# and trimming dead air/long breaths while preserving natural human cadence & SFX breathing room).
# Format: (scene_id, start_s, end_s, gap_after_s, anchor_id_or_None, text_label)
CUT_PLAN = [
    # --- Scene 01: Crash Before Failure (canonical 12s) ---
    # 0.60s lead-in before first sentence so car begins approaching cleanly
    ("scene-01", 3.10, 6.48, 0.95, "impact", "每辆新车在上路之前，都要先撞一次墙。"),
    ("scene-01", 6.88, 7.38, 0.25, None, "为什么？"),
    ("scene-01", 7.70, 11.60, 0.35, None, "因为你绝不想等到真正发生事故，才发现设计有漏洞。"),
    ("scene-01", 11.88, 13.86, 1.10, "network-question", "那么，AI网络的激励机制呢？"),

    # --- Scene 02: When Incentives Go Wrong (canonical 23s) ---
    ("scene-02", 15.44, 17.18, 0.22, None, "在去中心化的AI子网里，"),
    ("scene-02", 17.56, 19.24, 0.32, None, "矿工靠评分规则拿奖励。"),
    # Cut #07-#08 (19.70-22.70 stumble)
    ("scene-02", 23.42, 27.28, 0.45, None, "但如果规则偏重速度，又缺少质量门槛，会发生什么？"),
    ("scene-02", 28.32, 29.02, 0.20, "strategies-enter", "刷速度、"),
    ("scene-02", 29.36, 29.98, 0.20, None, "背题库、"),
    ("scene-02", 30.38, 31.06, 0.20, None, "凑字数，"),
    ("scene-02", 31.34, 33.42, 0.55, None, "甚至一个人多开十个低成本节点。"),
    ("scene-02", 34.78, 36.02, 0.24, None, "在我们的基线模拟里，"),
    ("scene-02", 36.56, 39.18, 0.28, "share-9163", "投机策略拿走了91.63%的收益，"),
    ("scene-02", 39.40, 42.72, 0.65, None, "踏实干活的诚实矿工，却只剩下微薄的净收益。"),
    ("scene-02", 43.92, 45.46, 0.22, None, "当低质量反而更赚钱，"),
    ("scene-02", 45.70, 46.92, 1.05, None, "整个网络就会被带偏。"),

    # --- Scene 03: Introducing Subnet Crash Test (canonical 13s) ---
    ("scene-03", 47.52, 49.48, 0.24, "brand-debut", "这就是 Subnet Crash Test，"),
    ("scene-03", 49.80, 51.88, 0.65, None, "子网激励机制碰撞实验室。"),
    ("scene-03", 52.98, 54.05, 0.18, "ui-showcase", "一个纯本地、"),
    ("scene-03", 54.42, 55.98, 0.24, None, "链下可复现的测试框架，"),
    # Cut #23 (56.34-58.04 stumble)
    ("scene-03", 58.88, 62.10, 0.95, None, "帮助开发者在上线前，把自己的激励机制先撞一遍。"),

    # --- Scene 04: Is It Really an Exploit? (canonical 17s) ---
    ("scene-04", 62.66, 63.82, 0.22, "question-scale", "可是问题也来了，"),
    ("scene-04", 64.54, 66.92, 0.42, None, "多开节点赚得更多就一定是漏洞吗？"),
    ("scene-04", 67.30, 67.82, 0.20, None, "不一定，"),
    ("scene-04", 68.06, 69.52, 0.42, None, "那可能只是规模优势。"),
    # Cut #29 (70.18-71.24 stumble)
    ("scene-04", 71.72, 76.14, 0.24, "three-controls", "所以我们设置了单节点、同节点数、同预算三重公平对照。"),
    ("scene-04", 76.68, 80.92, 0.95, "net-profit-eq", "扣除成本后，看的是可比条件下的净收益，而不是表面奖励。"),

    # --- Scene 05: Adaptive Exploit Finder (canonical 30s) ---
    # Cut #31-#34 (81.70-87.04 stumble)
    ("scene-05", 88.08, 89.66, 0.24, "unknown-strategy", "除了这四种已知套路，"),
    ("scene-05", 89.96, 92.08, 0.55, None, "如果还有我们没想到的钻空子方式呢？"),
    # Cut #37-#40 (92.92-98.20 stumble)
    ("scene-05", 99.10, 100.08, 0.12, "grid-180", "Adaptive"),
    ("scene-05", 100.50, 103.92, 0.22, None, "Exploit Finder 会在独立的双策略竞技场中，"),
    ("scene-05", 104.28, 107.18, 0.65, None, "用确定性网络自动遍历180种候选策略。"),
    ("scene-05", 107.82, 109.90, 0.14, "obj-a-825", "它还会把谁赚得更多，"),
    ("scene-05", 110.08, 112.42, 0.24, "obj-c-75", "和谁在单节点上真正占了便宜分开评估，"),
    ("scene-05", 112.66, 114.40, 0.95, None, "避免把规模收益误判成漏洞。"),

    # --- Scene 06: Push the Mechanism to Its Limits (canonical 25s) ---
    ("scene-06", 115.56, 116.92, 0.35, "vars-expand", "单测一次还不够。"),
    # Cut #47-#48 (117.90-122.33 stumble)
    ("scene-06", 123.00, 127.06, 0.22, None, "我们把节点规模、奖励池、成本和表现波动组合起来，"),
    ("scene-06", 127.32, 129.50, 0.28, "scan-324", "跑了324组标准压力测试，"),
    ("scene-06", 129.96, 131.36, 0.90, None, "基线A全军覆没。"),
    ("scene-06", 133.60, 141.80, 1.05, "boundary-n11", "临界边界分析还能直接标出，在指定的奖励池下，女巫扩张到第11个节点，诚实矿工就会首次转为亏损。"),

    # --- Scene 07: Repair. Retest. Verify. (canonical 30s) ---
    ("scene-07", 142.62, 145.04, 0.35, None, "找到问题，还要证明修复是真的有效。"),
    # Cut #54-#55 (145.49-147.83 stumble)
    ("scene-07", 148.76, 150.40, 0.22, "switch-b", "当我们切换到候选机制B，"),
    ("scene-07", 150.82, 153.98, 0.26, None, "拉高准确率权重，再加上质量门槛和验证规则，"),
    ("scene-07", 154.36, 155.42, 0.18, "profit-960", "在单场景当中，"),
    ("scene-07", 155.86, 159.36, 0.70, None, "诚实矿工净收益从43.74跃升到960。"),
    # Cut #59-#60 (160.42-163.27 stumble)
    ("scene-07", 163.72, 167.72, 0.45, "climax-324-pass", "更关键的是，我们在完全相同的324组条件下重跑批量回归，"),
    ("scene-07", 168.06, 171.30, 0.95, None, "从0变成324项全部通过，新增0失败；"),
    ("scene-07", 171.76, 173.16, 0.20, "adaptive-zero", "而在独立的自适应网络里，"),
    ("scene-07", 173.46, 175.92, 1.05, None, "低质量漏洞也从59降到了0。"),

    # --- Scene 08: Built for Subnet Developers (canonical 15s) ---
    # Cut #65-#66 (176.22-179.07 stumble)
    ("scene-08", 179.72, 183.68, 0.24, "tests-58", "整套工具纯前端离线运行，结果确定可复现，"),
    ("scene-08", 183.92, 186.14, 0.50, None, "58项引擎单元也全部测试通过。"),
    # Cut #69 (187.13-188.11 stumble)
    ("scene-08", 188.56, 192.28, 0.24, "boundary-note", "它通过简化链下模型，不宣称实网绝对安全，"),
    ("scene-08", 192.52, 196.82, 4.40, None, "而是让子网开发者在部署前，更早、更系统地看见激励风险。"),
]

CANONICAL_ANCHORS = {
    "scene-01": (12.0, {"impact": 3.6, "network-question": 7.8}),
    "scene-02": (23.0, {"strategies-enter": 6.2, "share-9163": 15.2}),
    "scene-03": (13.0, {"brand-debut": 0.6, "ui-showcase": 5.0}),
    "scene-04": (17.0, {"question-scale": 0.8, "three-controls": 5.4, "net-profit-eq": 13.0}),
    "scene-05": (30.0, {"unknown-strategy": 0.6, "grid-180": 5.6, "obj-a-825": 15.2, "obj-c-75": 22.2}),
    "scene-06": (25.0, {"vars-expand": 0.5, "scan-324": 7.6, "boundary-n11": 15.4}),
    "scene-07": (30.0, {"switch-b": 1.0, "profit-960": 7.2, "climax-324-pass": 16.5, "adaptive-zero": 24.4}),
    "scene-08": (15.0, {"tests-58": 0.5, "boundary-note": 6.2, "brand-outro": 11.1}),
}

LEAD_IN_SECONDS = 0.60
FADE_MS = 15


def load_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        ch = wf.getnchannels()
        n = wf.getnframes()
        raw = np.frombuffer(wf.readframes(n), dtype=np.int16).astype(np.float64) / 32768.0
    return raw.reshape(-1, ch)


def save_wav(path: Path, data: np.ndarray) -> None:
    clipped = np.clip(data, -0.99, 0.99)
    out = np.round(clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(data.shape[1])
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(out.tobytes())


def apply_cosine_fades(seg: np.ndarray, fade_samples: int) -> np.ndarray:
    out = seg.copy()
    f = min(fade_samples, len(out) // 3)
    if f > 1:
        ramp = 0.5 * (1.0 - np.cos(np.pi * np.linspace(0.0, 1.0, f)))
        out[:f] *= ramp[:, None]
        out[-f:] *= ramp[::-1, None]
    return out


def main() -> None:
    src = load_wav(SRC_WAV)
    fade_n = int(SAMPLE_RATE * FADE_MS / 1000.0)

    chunks = [np.zeros((int(LEAD_IN_SECONDS * SAMPLE_RATE), src.shape[1]), dtype=np.float64)]
    cursor = LEAD_IN_SECONDS

    scene_bounds: dict[str, list[float]] = {}
    anchor_times: dict[str, dict[str, tuple[float, str]]] = {}
    segments_out = []

    for idx, (sid, s_in, s_out, gap_after, anchor_id, text) in enumerate(CUT_PLAN):
        i0 = max(0, int(round(s_in * SAMPLE_RATE)))
        i1 = min(len(src), int(round(s_out * SAMPLE_RATE)))
        seg = apply_cosine_fades(src[i0:i1], fade_n)
        seg_dur = len(seg) / SAMPLE_RATE

        t_start = cursor
        t_end = cursor + seg_dur
        if sid not in scene_bounds:
            scene_bounds[sid] = [t_start if sid != "scene-01" else 0.0, t_end + gap_after]
        else:
            scene_bounds[sid][1] = t_end + gap_after

        if anchor_id:
            # Anchor offset positioned slightly before or right on key spoken phrase
            anchor_times.setdefault(sid, {})[anchor_id] = (t_start, text)

        segments_out.append(
            {
                "index": idx + 1,
                "sceneId": sid,
                "sourceStart": s_in,
                "sourceEnd": s_out,
                "timelineStart": round(t_start, 3),
                "timelineEnd": round(t_end, 3),
                "text": text,
            }
        )

        chunks.append(seg)
        if gap_after > 0:
            chunks.append(np.zeros((int(round(gap_after * SAMPLE_RATE)), src.shape[1]), dtype=np.float64))
        cursor = t_end + gap_after

    # Ensure exact 30fps frame boundary total duration
    total_dur = round(cursor * 30.0) / 30.0
    target_samples = int(round(total_dur * SAMPLE_RATE))
    joined = np.vstack(chunks)
    if len(joined) < target_samples:
        joined = np.vstack([joined, np.zeros((target_samples - len(joined), src.shape[1]), dtype=np.float64)])
    else:
        joined = joined[:target_samples]

    edited_raw = AUDIO_DIR / "narration-edited-raw.wav"
    cleaned_wav = AUDIO_DIR / "narration-cleaned.wav"
    cleaned_mp3 = AUDIO_DIR / "narration-cleaned.mp3"
    save_wav(edited_raw, joined)

    # Natural studio voice mastering (voice already isolated via ChatCut local AI Voice Isolation,
    # so only gentle high-pass, subtle breath hush, warm EQ, natural 2.2:1 smoothing & -15 LUFS norm)
    filter_chain = ",".join(
        [
            "highpass=f=75:p=2",
            "agate=threshold=0.012:ratio=2.5:range=0.25:attack=12:release=90",
            "equalizer=f=220:t=q:w=1.2:g=-1.5",
            "equalizer=f=3200:t=q:w=1.3:g=+2.0",
            "equalizer=f=7500:t=q:w=2.0:g=-1.5",
            "acompressor=threshold=-24dB:ratio=2.2:attack=10:release=140:makeup=4",
            "loudnorm=I=-15:TP=-1.5:LRA=8",
            "alimiter=limit=0.84:attack=4:release=45",
        ]
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(edited_raw),
            "-af", filter_chain,
            "-ar", str(SAMPLE_RATE), "-ac", "2", "-sample_fmt", "s16",
            str(cleaned_wav),
        ],
        check=True,
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(cleaned_wav),
            "-c:a", "libmp3lame", "-b:a", "192k",
            str(cleaned_mp3),
        ],
        check=True,
    )

    # Build continuous scene intervals + exact semantic anchors for narration-timing.json
    scene_order = [f"scene-0{i}" for i in range(1, 9)]
    scenes_json = []
    for idx, sid in enumerate(scene_order):
        s_start = 0.0 if idx == 0 else scenes_json[-1]["end"]
        s_end = total_dur if idx == len(scene_order) - 1 else round(scene_bounds[sid][1], 3)
        canon_dur, canon_anchors = CANONICAL_ANCHORS[sid]
        anchors_list = []
        for aid, canon_off in canon_anchors.items():
            if sid == "scene-08" and aid == "brand-outro":
                # Brand closing lockup begins cleanly 0.3s after last spoken word
                act_off = round((s_end - s_start) - 4.1, 3)
                kw = "Brand Closing Lockup"
            elif aid in anchor_times.get(sid, {}):
                t_abs, kw = anchor_times[sid][aid]
                # For impact, trigger right at end of sentence 1 ("撞一次墙")!
                if aid == "impact":
                    act_off = round((t_abs + 3.38) - s_start, 3)
                else:
                    act_off = round(max(0.15, (t_abs - s_start) - 0.15), 3)
            else:
                continue
            anchors_list.append(
                {
                    "id": aid,
                    "canonicalOffset": canon_off,
                    "actualOffset": round(min(s_end - s_start - 0.1, max(0.05, act_off)), 3),
                    "keyword": kw,
                }
            )
        anchors_list.sort(key=lambda a: a["actualOffset"])
        scenes_json.append(
            {
                "id": sid,
                "start": round(s_start, 3),
                "end": round(s_end, 3),
                "canonicalDuration": canon_dur,
                "anchors": anchors_list,
            }
        )

    timing_payload = {
        "schemaVersion": "1.0",
        "mode": "aligned",
        "narrationStatus": "aligned-human-recording",
        "narrationSourceFile": "assets/audio/narration-original.m4a",
        "narrationCleanedFile": "./narration-cleaned.mp3",
        "totalDuration": round(total_dur, 3),
        "notes": "Semantically aligned to real human recording after local ChatCut AI Voice Isolation and precision FFmpeg editorial cuts (10 stumbles/false starts + room noise & dead air removed).",
        "scenes": scenes_json,
        "segments": segments_out,
    }
    TIMING_JSON.write_text(json.dumps(timing_payload, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"Edited & mastered narration: {cleaned_wav} (duration={total_dur:.2f}s, cut {198.67 - total_dur:.2f}s of stumbles/pauses!)")
    for s in scenes_json:
        print(f"  {s['id']}: {s['start']:6.2f}s - {s['end']:6.2f}s  (dur={s['end']-s['start']:5.2f}s, canon={s['canonicalDuration']:4.1f}s)")


if __name__ == "__main__":
    main()
