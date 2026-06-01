import * as THREE from "../vendor/three.module.min.js";

const { useEffect, useMemo, useRef, useState } = React;
const h = React.createElement;
const STORAGE_KEY = "mini-aircraft-designer:v1";

const PLANE_TYPES = {
  glider: {
    label: "滑翔机",
    color: "#2f80ed",
    accent: "#f4c542",
    note: "长长的机翼像一双大手，适合慢慢滑翔。",
    defaults: {
      wingspan: 2.1,
      wingChord: 0.22,
      fuselageLength: 1.35,
      tailSize: 0.36,
      verticalTailSize: 0.28,
      aircraftWeight: 0.85,
      motorThrust: 4,
      cgPosition: 28,
    },
  },
  trainer: {
    label: "练习机",
    color: "#26a269",
    accent: "#ffbf69",
    note: "练习机很友好，适合学习平稳转弯和降落。",
    defaults: {
      wingspan: 1.35,
      wingChord: 0.3,
      fuselageLength: 1.05,
      tailSize: 0.32,
      verticalTailSize: 0.25,
      aircraftWeight: 1.05,
      motorThrust: 10,
      cgPosition: 25,
    },
  },
  airliner: {
    label: "客机风格",
    color: "#3d5a80",
    accent: "#ee6c4d",
    note: "像小客机一样，有较长的身体和整齐的机翼。",
    defaults: {
      wingspan: 1.65,
      wingChord: 0.26,
      fuselageLength: 1.65,
      tailSize: 0.3,
      verticalTailSize: 0.33,
      aircraftWeight: 1.7,
      motorThrust: 16,
      cgPosition: 27,
    },
  },
  fighter: {
    label: "战斗机风格",
    color: "#c44536",
    accent: "#ffe156",
    note: "短机翼加大推力，看起来更快，但需要更小心调平衡。",
    defaults: {
      wingspan: 1.0,
      wingChord: 0.34,
      fuselageLength: 1.25,
      tailSize: 0.24,
      verticalTailSize: 0.3,
      aircraftWeight: 1.25,
      motorThrust: 24,
      cgPosition: 23,
    },
  },
  biplane: {
    label: "双翼机",
    color: "#8b5cf6",
    accent: "#4ecdc4",
    note: "上下两层机翼给飞机更多托举力，样子也很经典。",
    defaults: {
      wingspan: 1.15,
      wingChord: 0.28,
      fuselageLength: 0.95,
      tailSize: 0.3,
      verticalTailSize: 0.24,
      aircraftWeight: 1.0,
      motorThrust: 12,
      cgPosition: 26,
    },
  },
};

const MISSIONS = {
  glide: {
    label: "最长滑翔",
    short: "轻、长翼、慢慢飞",
    type: "glider",
    params: PLANE_TYPES.glider.defaults,
  },
  slow: {
    label: "慢速稳定",
    short: "大机翼、稳尾巴",
    type: "trainer",
    params: {
      wingspan: 1.55,
      wingChord: 0.34,
      fuselageLength: 1.05,
      tailSize: 0.38,
      verticalTailSize: 0.3,
      aircraftWeight: 0.95,
      motorThrust: 9,
      cgPosition: 25,
    },
  },
  fast: {
    label: "高速飞机",
    short: "推力大、阻力少",
    type: "fighter",
    params: PLANE_TYPES.fighter.defaults,
  },
  trainer: {
    label: "RC 练习机",
    short: "好控制、好降落",
    type: "trainer",
    params: PLANE_TYPES.trainer.defaults,
  },
};

const SLIDERS = [
  {
    key: "wingspan",
    label: "翼展",
    unit: "m",
    min: 0.6,
    max: 2.4,
    step: 0.05,
    tip: "机翼越长，通常越会慢慢滑翔。",
  },
  {
    key: "wingChord",
    label: "翼弦",
    unit: "m",
    min: 0.12,
    max: 0.55,
    step: 0.01,
    tip: "翼弦越宽，机翼面积越大。",
  },
  {
    key: "fuselageLength",
    label: "机身长度",
    unit: "m",
    min: 0.5,
    max: 2.2,
    step: 0.05,
    tip: "长一点的机身能给尾翼更多发挥空间。",
  },
  {
    key: "tailSize",
    label: "水平尾翼",
    unit: "m",
    min: 0.12,
    max: 0.7,
    step: 0.01,
    tip: "大一点的尾翼能帮助飞机抬头和低头更平稳。",
  },
  {
    key: "verticalTailSize",
    label: "垂直尾翼",
    unit: "m",
    min: 0.08,
    max: 0.6,
    step: 0.01,
    tip: "垂直尾翼像船舵，帮助飞机飞直。",
  },
  {
    key: "aircraftWeight",
    label: "重量",
    unit: "kg",
    min: 0.25,
    max: 5,
    step: 0.05,
    tip: "飞机越轻，机翼越容易托住它。",
  },
  {
    key: "motorThrust",
    label: "电机推力",
    unit: "N",
    min: 1,
    max: 55,
    step: 1,
    tip: "推力越大，爬升会更有劲。",
  },
  {
    key: "cgPosition",
    label: "重心位置",
    unit: "% 翼弦",
    min: 15,
    max: 45,
    step: 1,
    tip: "重心太靠后，飞机可能会变得很难控制。",
  },
];

const DEFAULT_DESIGN = {
  name: "我的第一架飞机",
  planeType: "trainer",
  mission: "trainer",
  engineerMode: false,
  ...PLANE_TYPES.trainer.defaults,
};

const DEFAULT_FLIGHT = {
  isFlying: false,
  landingMode: false,
  crashed: false,
  throttle: 58,
  pitch: 0,
  turn: 0,
  gearDown: true,
  flapSetting: 1,
  cameraMode: "chase",
  emergency: null,
  emergencyChecked: false,
  emergencyNotice: null,
};

const CAMERA_MODES = [
  { key: "chase", label: "跟随" },
  { key: "cockpit", label: "驾驶舱" },
  { key: "ground", label: "地面" },
  { key: "orbit", label: "观察" },
];

const EMERGENCY_TYPES = [
  {
    key: "wind",
    label: "突遇阵风",
    message: "一阵风把飞机推偏了，机翼会有一点点晃。",
    action: "把方向回正，油门保持中等，慢慢稳住。",
  },
  {
    key: "battery",
    label: "电池电量低",
    message: "电池快没电了，飞机可能慢慢掉高度。",
    action: "降低油门，保持机翼水平，准备平稳降落。",
  },
  {
    key: "motor",
    label: "电机抖动",
    message: "电机忽快忽慢，螺旋桨动力不太稳定。",
    action: "不要猛拉抬头，先回正，再轻轻降落。",
  },
  {
    key: "cg",
    label: "重心警告",
    message: "飞机开始上下点头，可能是重心不太舒服。",
    action: "轻轻低头并回正，降落后检查重心位置。",
  },
];

function chooseEmergency(design, calc) {
  const candidates = [EMERGENCY_TYPES[0], EMERGENCY_TYPES[2]];

  if (calc.thrustToWeight < 0.7 || design.motorThrust < 8) {
    candidates.push(EMERGENCY_TYPES[1]);
  }

  if (calc.stabilityScore < 70 || design.cgPosition < 21 || design.cgPosition > 31) {
    candidates.push(EMERGENCY_TYPES[3]);
  }

  const emergency = candidates[Math.floor(Math.random() * candidates.length)];
  return { ...emergency, id: Date.now() };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function lerp(current, target, amount) {
  return current + (target - current) * amount;
}

function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function turnAngleToward(current, target, amount) {
  return wrapAngle(current + wrapAngle(target - current) * amount);
}

function applyAircraftAttitude(root, heading, bank, pitch) {
  const renderYaw = -heading;
  const yawQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), renderYaw);
  const pitchAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(yawQuat).normalize();
  const pitchQuat = new THREE.Quaternion().setFromAxisAngle(pitchAxis, pitch);
  const yawPitchQuat = pitchQuat.clone().multiply(yawQuat);
  const rollAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(yawPitchQuat).normalize();
  const rollQuat = new THREE.Quaternion().setFromAxisAngle(rollAxis, bank);
  root.quaternion.copy(rollQuat).multiply(pitchQuat).multiply(yawQuat);
}

function easeAircraftAttitude(root, state, headingTarget, bankTarget, pitchTarget, headingEase, bankEase, pitchEase) {
  state.visualHeading = turnAngleToward(state.visualHeading, headingTarget, headingEase);
  state.visualBank = lerp(state.visualBank, bankTarget, bankEase);
  state.visualPitch = lerp(state.visualPitch, pitchTarget, pitchEase);
  applyAircraftAttitude(root, state.visualHeading, state.visualBank, state.visualPitch);
}

function round(value, places = 2) {
  return Number(value).toFixed(places);
}

function loadDesign() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...DEFAULT_DESIGN, ...saved } : DEFAULT_DESIGN;
  } catch {
    return DEFAULT_DESIGN;
  }
}

function calculate(design) {
  const wingCount = design.planeType === "biplane" ? 2 : 1;
  const wingArea = design.wingspan * design.wingChord * wingCount;
  const aspectRatio = (design.wingspan * design.wingspan) / wingArea;
  const weightForce = design.aircraftWeight * 9.81;
  const wingLoading = design.aircraftWeight / wingArea;
  const wingLoadingN = weightForce / wingArea;
  const thrustToWeight = design.motorThrust / weightForce;
  const tailPower = (design.tailSize * design.verticalTailSize) / Math.max(0.08, wingArea);

  const cgScore = clamp(100 - Math.abs(design.cgPosition - 26) * 5.5, 0, 100);
  const tailScore = clamp(tailPower * 190, 0, 100);
  const loadingScore = clamp(100 - Math.max(0, wingLoading - 3.2) * 13, 0, 100);
  const balanceBonus = design.cgPosition >= 20 && design.cgPosition <= 32 ? 12 : -8;
  const stabilityScore = Math.round(
    clamp(cgScore * 0.42 + tailScore * 0.32 + loadingScore * 0.26 + balanceBonus, 0, 100),
  );

  return {
    wingArea,
    aspectRatio,
    wingLoading,
    wingLoadingN,
    thrustToWeight,
    tailPower,
    stabilityScore,
  };
}

function missionScore(mission, design, calc) {
  if (mission === "glide") {
    return clamp(calc.aspectRatio * 9 + (8 - calc.wingLoading) * 8 + calc.stabilityScore * 0.35, 0, 100);
  }

  if (mission === "slow") {
    return clamp((7 - calc.wingLoading) * 11 + calc.stabilityScore * 0.55, 0, 100);
  }

  if (mission === "fast") {
    return clamp(calc.thrustToWeight * 55 + (6 - calc.aspectRatio) * 6 + (40 - calc.wingLoading) * 0.35, 0, 100);
  }

  return clamp(calc.stabilityScore * 0.7 + (calc.thrustToWeight > 0.65 ? 22 : 10), 0, 100);
}

function getAdvice(design, calc) {
  const messages = [];

  if (calc.wingLoading < 3) {
    messages.push("大机翼加轻重量，适合慢慢飞和轻轻降落。");
  } else if (calc.wingLoading > 6) {
    messages.push("这架飞机偏重，可能需要更快的速度才能飞起来。");
  } else {
    messages.push("机翼和重量搭配得比较平衡。");
  }

  if (design.cgPosition > 32) {
    messages.push("重心有点靠后，飞机可能会晃来晃去。");
  } else if (design.cgPosition < 20) {
    messages.push("重心很靠前，飞机可能会低头太多。");
  } else {
    messages.push("重心在比较友好的范围里。");
  }

  if (design.tailSize > 0.35 || design.verticalTailSize > 0.3) {
    messages.push("尾翼比较大，能帮助飞机更稳地飞直。");
  } else {
    messages.push("尾翼小一点会更灵活，但也更需要细心调整。");
  }

  if (calc.thrustToWeight > 1) {
    messages.push("推力很强，像小火箭一样有劲。");
  } else if (calc.thrustToWeight < 0.45) {
    messages.push("推力偏温和，适合滑翔或慢慢飞。");
  }

  return messages;
}

function scoreLabel(score) {
  if (score >= 85) return "超级棒";
  if (score >= 70) return "很不错";
  if (score >= 50) return "还能再调";
  return "需要帮忙";
}

function App() {
  const [design, setDesign] = useState(loadDesign);
  const [reportOpen, setReportOpen] = useState(false);
  const [flight, setFlight] = useState(DEFAULT_FLIGHT);

  const planeType = PLANE_TYPES[design.planeType];
  const calc = useMemo(() => calculate(design), [design]);
  const advice = useMemo(() => getAdvice(design, calc), [design, calc]);
  const missionReadiness = Math.round(missionScore(design.mission, design, calc));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(design));
  }, [design]);

  useEffect(() => {
    if (!flight.isFlying || flight.emergency || flight.emergencyChecked) {
      return undefined;
    }

    const delay = 4500 + Math.random() * 6500;
    const timer = window.setTimeout(() => {
      setFlight((current) => {
        if (!current.isFlying || current.emergency || current.emergencyChecked) {
          return current;
        }

        if (Math.random() < 0.55) {
          return {
            ...current,
            emergency: chooseEmergency(design, calc),
            emergencyChecked: true,
            emergencyNotice: null,
          };
        }

        return {
          ...current,
          emergencyChecked: true,
          emergencyNotice: "这次飞行目前一切正常，继续观察天空。",
        };
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [flight.isFlying, flight.emergency, flight.emergencyChecked, design, calc]);

  function updateDesign(patch) {
    setDesign((current) => ({ ...current, ...patch }));
  }

  function updateFlight(patch) {
    setFlight((current) => ({ ...current, ...patch }));
  }

  function setPlaneType(type) {
    updateFlight({
      isFlying: false,
      landingMode: false,
      crashed: false,
      pitch: 0,
      turn: 0,
      gearDown: true,
      flapSetting: 1,
      cameraMode: "chase",
      emergency: null,
      emergencyChecked: false,
      emergencyNotice: null,
    });
    updateDesign({ planeType: type, ...PLANE_TYPES[type].defaults });
  }

  function setMission(key) {
    const mission = MISSIONS[key];
    updateFlight({
      isFlying: false,
      landingMode: false,
      crashed: false,
      pitch: 0,
      turn: 0,
      throttle: key === "fast" ? 78 : 58,
      gearDown: true,
      flapSetting: 1,
      cameraMode: "chase",
      emergency: null,
      emergencyChecked: false,
      emergencyNotice: null,
    });
    updateDesign({ mission: key, planeType: mission.type, ...mission.params });
  }

  return h(
    React.Fragment,
    null,
    h(
      "main",
      { className: "app-shell" },
      h(
        "header",
        { className: "top-bar" },
        h(
          "div",
          { className: "brand-block" },
          h("p", { className: "eyebrow" }, "儿童航空设计实验室"),
          h("h1", null, "Mini Aircraft Designer"),
        ),
        h(
          "label",
          { className: "name-field" },
          h("span", null, "飞机名字"),
          h("input", {
            value: design.name,
            maxLength: 32,
            onChange: (event) => updateDesign({ name: event.target.value }),
            "aria-label": "飞机名字",
          }),
        ),
        h(
          "label",
          { className: "mode-switch" },
          h("input", {
            type: "checkbox",
            checked: design.engineerMode,
            onChange: (event) => updateDesign({ engineerMode: event.target.checked }),
          }),
          h("span", { className: "switch-track" }, h("span", { className: "switch-knob" })),
          h("strong", null, "工程师模式"),
        ),
      ),
      h(
        "section",
        { className: "workspace" },
        h(
          "aside",
          { className: "control-panel", "aria-label": "设计控制台" },
          h("h2", null, "设计控制台"),
          h(PlaneTypeSelector, { design, setPlaneType }),
          h(MissionMode, { active: design.mission, setMission }),
          h(FlightController, { flight, updateFlight, calc }),
          h(SliderBoard, { design, updateDesign }),
        ),
        h(
          "section",
          { className: "sky-stage", "aria-label": "3D 飞机预览" },
          h(AircraftPreview, { design, planeType, flight, updateFlight }),
          h(
            "div",
            { className: "stage-label" },
            h("strong", null, planeType.label),
            h("span", null, planeType.note),
          ),
          h(
            "div",
            { className: "mission-meter" },
            h("span", null, MISSIONS[design.mission].label),
            h("strong", null, `${missionReadiness}%`),
            h("div", { className: "meter-track" }, h("div", { style: { width: `${missionReadiness}%` } })),
          ),
          flight.crashed
            ? h(
                "div",
                { className: "crash-overlay", role: "alert" },
                h("strong", null, "Crash"),
                h("span", null, "飞机坠毁在跑道外"),
              )
            : null,
        ),
        h(
          "aside",
          { className: "results-panel", "aria-label": "计算结果" },
          h("h2", null, "飞行小仪表"),
          h(Metrics, { calc, engineerMode: design.engineerMode }),
          h(AdvicePanel, { advice, stabilityScore: calc.stabilityScore }),
          design.engineerMode ? h(EngineerPanel, { design, calc }) : null,
          h(SafetyNote),
          h(
            "button",
            { className: "report-button", onClick: () => setReportOpen(true) },
            h("span", { "aria-hidden": "true" }, "PRINT"),
            "生成 My Aircraft Report",
          ),
        ),
      ),
    ),
    reportOpen
      ? h(ReportDialog, {
          design,
          calc,
          advice,
          missionReadiness,
          onClose: () => setReportOpen(false),
        })
      : null,
  );
}

function PlaneTypeSelector({ design, setPlaneType }) {
  return h(
    "section",
    { className: "tool-section" },
    h("h3", null, "飞机类型"),
    h(
      "div",
      { className: "type-grid" },
      Object.entries(PLANE_TYPES).map(([key, type]) =>
        h(
          "button",
          {
            key,
            className: `choice-button ${design.planeType === key ? "active" : ""}`,
            onClick: () => setPlaneType(key),
          },
          h("span", { className: "plane-chip", style: { background: type.color } }),
          type.label,
        ),
      ),
    ),
  );
}

function MissionMode({ active, setMission }) {
  return h(
    "section",
    { className: "tool-section" },
    h("h3", null, "Mission Mode"),
    h(
      "div",
      { className: "mission-grid" },
      Object.entries(MISSIONS).map(([key, mission]) =>
        h(
          "button",
          {
            key,
            className: `mission-button ${active === key ? "active" : ""}`,
            onClick: () => setMission(key),
          },
          h("strong", null, mission.label),
          h("span", null, mission.short),
        ),
      ),
    ),
  );
}

function FlightController({ flight, updateFlight, calc }) {
  const neutralTimers = useRef({});
  const emergency = flight.emergency;
  const flapLabels = ["收起", "起飞", "降落"];
  const liftLevel = Math.round(
    clamp(
      30 + (100 - calc.wingLoading * 9) * 0.33 + flight.throttle * 0.4 + flight.pitch * 7 + flight.flapSetting * 8,
      0,
      100,
    ),
  );
  const dragPenalty = flight.gearDown ? 8 : 0;
  const speedLevel = Math.round(clamp(flight.throttle * calc.thrustToWeight * 0.88 - flight.flapSetting * 6 - dragPenalty, 0, 100));
  const readyText = calc.thrustToWeight < 0.35
    ? "推力有点小"
    : calc.stabilityScore < 45
      ? "先调稳一点"
      : "准备起飞";
  const statusText = flight.crashed ? "Crash" : emergency ? "紧急训练" : flight.landingMode ? "手动降落" : flight.isFlying ? "正在飞行" : readyText;

  function nudge(key, amount, min, max) {
    updateFlight({ [key]: clamp(flight[key] + amount, min, max) });
  }

  useEffect(() => () => {
    Object.values(neutralTimers.current).forEach((timer) => window.clearTimeout(timer));
  }, []);

  function pulseControl(key, value) {
    window.clearTimeout(neutralTimers.current[key]);
    updateFlight({ [key]: value });
    neutralTimers.current[key] = window.setTimeout(() => {
      updateFlight({ [key]: 0 });
    }, 650);
  }

  function centerFlightControls(extra = {}) {
    window.clearTimeout(neutralTimers.current.pitch);
    window.clearTimeout(neutralTimers.current.turn);
    updateFlight({ pitch: 0, turn: 0, ...extra });
  }

  function toggleFlight() {
    if (flight.crashed) {
      centerFlightControls({
        isFlying: false,
        landingMode: false,
        crashed: false,
        throttle: 58,
        gearDown: true,
        flapSetting: 1,
        emergency: null,
        emergencyChecked: false,
        emergencyNotice: "飞机已重置，可以重新起飞。",
      });
      return;
    }

    if (flight.isFlying) {
      if (flight.landingMode) {
        updateFlight({
          landingMode: false,
          pitch: 0.8,
          turn: 0,
          throttle: Math.max(68, flight.throttle),
          gearDown: false,
          flapSetting: 1,
          emergencyNotice: "复飞：加大油门、轻轻抬头，重新爬升到安全高度。",
        });
        return;
      }

      updateFlight({
        landingMode: true,
        pitch: 0,
        turn: 0,
        throttle: Math.min(flight.throttle, 46),
        gearDown: true,
        flapSetting: 2,
        emergency: null,
        emergencyNotice: "手动降落：对准跑道，放下起落架和襟翼。慢慢减小油门，快接地时轻轻抬头。",
      });
      return;
    }

    updateFlight({
      isFlying: true,
      landingMode: false,
      crashed: false,
      pitch: 1,
      turn: 0,
      gearDown: true,
      flapSetting: 1,
      emergency: null,
      emergencyChecked: false,
      emergencyNotice: "起飞滑跑：速度够了以后会轻轻抬轮。",
    });
  }

  function resolveEmergency() {
    updateFlight({
      emergency: null,
      emergencyNotice: "处理完成，飞机恢复平稳。继续观察，必要时准备降落。",
      pitch: 0,
      turn: 0,
      landingMode: true,
      gearDown: true,
      flapSetting: 2,
      throttle: Math.min(flight.throttle, 64),
    });
  }

  return h(
    "section",
    {
      className: `remote-panel ${flight.isFlying ? "flying" : ""} ${flight.landingMode ? "landing-mode" : ""} ${flight.crashed ? "crashed" : ""} ${emergency ? "emergency" : ""}`,
      "aria-label": "RC 遥控器",
    },
    h(
      "div",
      { className: "remote-head" },
      h("div", null, h("span", null, "RC 遥控器"), h("strong", null, statusText)),
      h("div", { className: "remote-light", "aria-hidden": "true" }),
    ),
    h(
      "div",
      { className: "remote-actions" },
      h(
        "button",
        {
          className: "takeoff-button",
          onClick: toggleFlight,
        },
        flight.crashed ? "重新开始" : flight.isFlying ? (flight.landingMode ? "复飞" : "手动降落") : "起飞",
      ),
      h(
        "button",
        { onClick: () => centerFlightControls({ throttle: Math.max(45, flight.throttle) }) },
        "回正",
      ),
    ),
    h(
      "div",
      { className: "remote-pad" },
      h("button", { onClick: () => pulseControl("pitch", 1.2), "aria-label": "抬头" }, "↑"),
      h("button", { onClick: () => pulseControl("turn", -1.2), "aria-label": "左转" }, "←"),
      h("button", { onClick: () => centerFlightControls(), "aria-label": "回正" }, "•"),
      h("button", { onClick: () => pulseControl("turn", 1.2), "aria-label": "右转" }, "→"),
      h("button", { onClick: () => pulseControl("pitch", -1.2), "aria-label": "低头" }, "↓"),
    ),
    h(
      "div",
      { className: "throttle-control" },
      h("span", null, "油门"),
      h("button", { onClick: () => nudge("throttle", -8, 0, 100), "aria-label": "减小油门" }, "−"),
      h("strong", null, `${flight.throttle}%`),
      h("button", { onClick: () => nudge("throttle", 8, 0, 100), "aria-label": "增加油门" }, "+"),
    ),
    h(
      "div",
      { className: "gear-flap-control" },
      h(
        "button",
        {
          onClick: () => updateFlight({ gearDown: !flight.gearDown }),
          "aria-label": flight.gearDown ? "收起起落架" : "放下起落架",
        },
        flight.gearDown ? "收起起落架" : "放下起落架",
      ),
      h(
        "button",
        {
          onClick: () => updateFlight({ flapSetting: (flight.flapSetting + 1) % 3 }),
          "aria-label": "切换襟翼",
        },
        `襟翼：${flapLabels[flight.flapSetting]}`,
      ),
    ),
    h(
      "div",
      { className: "camera-control", "aria-label": "相机视角" },
      h("span", null, "相机"),
      CAMERA_MODES.map((mode) =>
        h(
          "button",
          {
            key: mode.key,
            className: flight.cameraMode === mode.key ? "active" : "",
            onClick: () => updateFlight({ cameraMode: mode.key }),
          },
          mode.label,
        ),
      ),
    ),
    h(
      "div",
      { className: "flight-readout" },
      h("span", null, `升力 ${liftLevel}%`),
      h("span", null, `速度 ${speedLevel}%`),
    ),
    emergency
      ? h(EmergencyCard, { emergency, resolveEmergency })
      : flight.emergencyNotice
        ? h("div", { className: "clear-card" }, h("strong", null, "飞行广播"), h("span", null, flight.emergencyNotice))
        : null,
    h(
      "p",
      { className: "remote-tip" },
      emergency
        ? "训练目标：先稳住飞机，再选择安全降落。真实 RC 飞机要听有经验成年人的指导。"
        : flight.crashed
        ? "Crash：飞机落在跑道外。点击重新开始，再试一次对准跑道。"
        : flight.landingMode
        ? "手动降落：用油门控制下沉，用抬头按钮轻轻拉平；轮子碰到跑道后会进入降落滑跑。"
        : flight.isFlying
        ? "小提示：可以切换跟随、驾驶舱或地面相机；降落前放下起落架和襟翼会更稳。"
        : "先点起飞，再像遥控飞机一样调整方向和油门。",
    ),
  );
}

function EmergencyCard({ emergency, resolveEmergency }) {
  return h(
    "div",
    { className: "emergency-card", role: "alert" },
    h("strong", null, emergency.label),
    h("p", null, emergency.message),
    h("span", null, emergency.action),
    h("button", { onClick: resolveEmergency }, "我已处理"),
  );
}

function SliderBoard({ design, updateDesign }) {
  return h(
    "section",
    { className: "tool-section slider-section" },
    h("h3", null, "调整零件"),
    SLIDERS.map((slider) =>
      h(
        "label",
        { className: "slider-row", key: slider.key },
        h(
          "span",
          { className: "slider-label" },
          h("strong", null, slider.label),
          h("em", null, slider.tip),
        ),
        h(
          "span",
          { className: "slider-value" },
          `${round(design[slider.key], slider.step < 0.05 ? 2 : 1)} ${slider.unit}`,
        ),
        h("input", {
          type: "range",
          min: slider.min,
          max: slider.max,
          step: slider.step,
          value: design[slider.key],
          onChange: (event) => updateDesign({ [slider.key]: Number(event.target.value) }),
        }),
      ),
    ),
  );
}

function Metrics({ calc, engineerMode }) {
  const childMetrics = [
    {
      label: "机翼面积",
      value: `${round(calc.wingArea)} m²`,
      helper: "更大的面积能托住更多空气。",
    },
    {
      label: "细长比",
      value: round(calc.aspectRatio, 1),
      helper: "数字越大，机翼越细长。",
    },
    {
      label: "翼载",
      value: `${round(calc.wingLoading, 1)} kg/m²`,
      helper: "数字越小，越容易慢慢飞。",
    },
    {
      label: "推重比",
      value: round(calc.thrustToWeight, 2),
      helper: "超过 1 代表推力很强。",
    },
    {
      label: "稳定分",
      value: `${calc.stabilityScore}/100`,
      helper: scoreLabel(calc.stabilityScore),
    },
  ];

  return h(
    "div",
    { className: "metric-grid" },
    childMetrics.map((metric) =>
      h(
        "article",
        { className: "metric-card", key: metric.label },
        h("span", null, metric.label),
        h("strong", null, metric.value),
        h("small", null, metric.helper),
      ),
    ),
    engineerMode
      ? h(
          "article",
          { className: "metric-card engineer-metric" },
          h("span", null, "翼载力"),
          h("strong", null, `${round(calc.wingLoadingN, 0)} N/m²`),
          h("small", null, "重量力 ÷ 机翼面积"),
        )
      : null,
  );
}

function AdvicePanel({ advice, stabilityScore }) {
  return h(
    "section",
    { className: "advice-panel" },
    h("div", { className: "score-ring", style: { "--score": stabilityScore } }, h("strong", null, stabilityScore), h("span", null, "稳定")),
    h(
      "div",
      null,
      h("h3", null, "飞行小提示"),
      h(
        "ul",
        null,
        advice.map((item) => h("li", { key: item }, item)),
      ),
    ),
  );
}

function EngineerPanel({ design, calc }) {
  return h(
    "section",
    { className: "engineer-panel" },
    h("h3", null, "工程师模式"),
    h("p", null, "这些是简化公式，只用来学习概念，不用于真实设计认证。"),
    h(
      "dl",
      null,
      h("dt", null, "机翼面积"),
      h("dd", null, "翼展 × 翼弦 × 机翼层数"),
      h("dt", null, "细长比"),
      h("dd", null, "翼展² ÷ 机翼面积"),
      h("dt", null, "翼载"),
      h("dd", null, "重量 ÷ 机翼面积"),
      h("dt", null, "推重比"),
      h("dd", null, "推力 ÷ (质量 × 9.81)"),
      h("dt", null, "当前尾翼能力"),
      h("dd", null, round(calc.tailPower, 2)),
      h("dt", null, "当前重心"),
      h("dd", null, `${design.cgPosition}% 翼弦`),
    ),
  );
}

function SafetyNote() {
  return h(
    "p",
    { className: "safety-note" },
    "安全提醒：这是一个教育玩具设计 app，不是认证飞机设计工具。真正制作或放飞 RC 飞机前，请让有经验的成年人检查结构、重心、电池和飞行场地。",
  );
}

function ReportDialog({ design, calc, advice, missionReadiness, onClose }) {
  const rows = [
    ["飞机类型", PLANE_TYPES[design.planeType].label],
    ["任务", MISSIONS[design.mission].label],
    ["翼展", `${round(design.wingspan, 2)} m`],
    ["翼弦", `${round(design.wingChord, 2)} m`],
    ["机身长度", `${round(design.fuselageLength, 2)} m`],
    ["水平尾翼", `${round(design.tailSize, 2)} m`],
    ["垂直尾翼", `${round(design.verticalTailSize, 2)} m`],
    ["重量", `${round(design.aircraftWeight, 2)} kg`],
    ["电机推力", `${round(design.motorThrust, 0)} N`],
    ["重心位置", `${round(design.cgPosition, 0)}% 翼弦`],
  ];

  const scoreRows = [
    ["机翼面积", `${round(calc.wingArea, 2)} m²`],
    ["细长比", round(calc.aspectRatio, 1)],
    ["翼载", `${round(calc.wingLoading, 1)} kg/m²`],
    ["推重比", round(calc.thrustToWeight, 2)],
    ["稳定分", `${calc.stabilityScore}/100`],
    ["任务准备度", `${missionReadiness}%`],
  ];

  return h(
    "div",
    { className: "report-overlay", role: "dialog", "aria-modal": "true", "aria-label": "My Aircraft Report" },
    h(
      "section",
      { className: "report-sheet" },
      h(
        "div",
        { className: "report-actions" },
        h("button", { onClick: () => window.print() }, "打印"),
        h("button", { onClick: onClose }, "关闭"),
      ),
      h("p", { className: "report-kicker" }, "My Aircraft Report"),
      h("h2", null, design.name || "未命名飞机"),
      h("p", null, "这份报告记录了你的飞机参数、飞行小分数和学习提示。"),
      h(
        "div",
        { className: "report-columns" },
        h(ReportTable, { title: "参数", rows }),
        h(ReportTable, { title: "分数", rows: scoreRows }),
      ),
      h("h3", null, "我学到了什么"),
      h(
        "ul",
        null,
        advice.map((item) => h("li", { key: item }, item)),
      ),
      h(
        "p",
        { className: "report-note" },
        "注意：这只是教育玩具报告。真实 RC 飞机在制作或飞行前，必须由有经验的成年人检查。",
      ),
    ),
  );
}

function ReportTable({ title, rows }) {
  return h(
    "table",
    null,
    h("caption", null, title),
    h(
      "tbody",
      null,
      rows.map(([label, value]) =>
        h(
          "tr",
          { key: label },
          h("th", null, label),
          h("td", null, value),
        ),
      ),
    ),
  );
}

function AircraftPreview({ design, planeType, flight, updateFlight }) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const updateFlightRef = useRef(updateFlight);

  useEffect(() => {
    updateFlightRef.current = updateFlight;
  }, [updateFlight]);

  useEffect(() => {
    const host = hostRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#dff5ff");

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
    camera.position.set(2.9, 1.85, 5.1);
    camera.lookAt(0, -0.45, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    host.appendChild(renderer.domElement);

    const root = new THREE.Group();
    root.rotation.y = -0.4;
    scene.add(root);

    const ambient = new THREE.HemisphereLight("#ffffff", "#9cc4d6", 2.6);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight("#ffffff", 2.2);
    sun.position.set(3, 5, 4);
    sun.castShadow = true;
    scene.add(sun);

    const runway = createRunwayScene();
    scene.add(runway);

    const practiceGrid = new THREE.GridHelper(600, 120, "#86b7c8", "#c5e4ef");
    practiceGrid.position.y = -0.34;
    scene.add(practiceGrid);

    const clouds = createCloudField();
    scene.add(clouds);

    const state = {
      scene,
      camera,
      renderer,
      root,
      practiceGrid,
      frame: 0,
      dragging: false,
      lastX: 0,
      targetRotation: root.rotation.y,
      zoom: 1,
      flight: DEFAULT_FLIGHT,
      design,
      lastNow: performance.now(),
      flightHeading: 0,
      visualHeading: 0,
      visualBank: 0,
      visualPitch: 0,
      flightZ: 0,
      flightAltitude: 0,
      flightPhase: "parked",
      groundSpeed: 0,
      runwayX: -1.85,
      touchdownReported: false,
      landingCompleteReported: false,
      crashReported: false,
      gearMotion: 1,
      flapMotion: 0.35,
      warningPulse: 0,
      cameraLook: new THREE.Vector3(0, -0.45, 0),
    };

    function resize() {
      const rect = host.getBoundingClientRect();
      const width = Math.max(320, rect.width);
      const height = Math.max(300, rect.height);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    function onPointerDown(event) {
      state.dragging = true;
      state.lastX = event.clientX;
      host.setPointerCapture(event.pointerId);
    }

    function onPointerMove(event) {
      if (!state.dragging) return;
      const delta = event.clientX - state.lastX;
      state.targetRotation += delta * 0.01;
      state.lastX = event.clientX;
    }

    function onPointerUp(event) {
      state.dragging = false;
      if (host.hasPointerCapture(event.pointerId)) {
        host.releasePointerCapture(event.pointerId);
      }
    }

    function onWheel(event) {
      event.preventDefault();
      state.zoom = clamp(state.zoom + event.deltaY * 0.001, 0.75, 1.35);
      camera.position.set(2.9 * state.zoom, 1.85 * state.zoom, 5.1 * state.zoom);
      camera.lookAt(0, -0.45, 0);
    }

    function animate() {
      state.frame = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.008, (now - state.lastNow) / 1000));
      state.lastNow = now;

      const controls = state.flight || DEFAULT_FLIGHT;
      const currentDesign = state.design || design;
      const emergencyKey = controls.crashed ? "crash" : controls.emergency?.key;
      let propellerSpeed = controls.isFlying ? 0.5 + controls.throttle * 0.028 : 0.08 + controls.throttle * 0.004;
      if (controls.crashed) {
        propellerSpeed = 0;
      }
      if (emergencyKey === "battery") {
        propellerSpeed *= 0.62;
      }
      if (emergencyKey === "motor") {
        propellerSpeed *= 0.35 + Math.abs(Math.sin(now * 0.018)) * 0.85;
      }
      root.userData.propellers?.forEach((propeller) => {
        propeller.rotation.x += propellerSpeed;
      });

      const gearTarget = controls.gearDown ? 1 : 0;
      const flapTarget = controls.flapSetting / 2;
      state.gearMotion = lerp(state.gearMotion, gearTarget, 0.08);
      state.flapMotion = lerp(state.flapMotion, flapTarget, 0.07);
      animateAircraftDetails(root, state, controls, now);

      if (controls.crashed) {
        state.flightPhase = "crash";
        state.groundSpeed = 0;
        state.flightAltitude = 0;
        root.position.y += (0 - root.position.y) * 0.18;
        easeAircraftAttitude(root, state, state.flightHeading, 0.36, -0.08, 0.08, 0.1, 0.08);
      } else if (controls.isFlying) {
        const thrust = controls.throttle / 100;
        const wingCount = currentDesign.planeType === "biplane" ? 2 : 1;
        const wingArea = currentDesign.wingspan * currentDesign.wingChord * wingCount;
        const wingHelp = clamp(wingArea / Math.max(0.2, currentDesign.aircraftWeight * 0.42), 0.55, 1.55);
        const landingMode = Boolean(controls.landingMode);
        const emergencyAltitude = emergencyKey === "battery" ? -0.25 : emergencyKey === "motor" ? -0.12 : 0;
        const emergencyTurn = emergencyKey === "wind" ? Math.sin(now * 0.006) * 0.78 : 0;
        const emergencyPitch = emergencyKey === "cg" ? Math.sin(now * 0.012) * 0.32 : emergencyKey === "motor" ? -0.08 : 0;
        const emergencyRoll = emergencyKey === "wind" ? Math.sin(now * 0.01) * 0.32 : emergencyKey === "cg" ? Math.sin(now * 0.008) * 0.12 : 0;
        const targetAltitude = clamp(
          0.36 + thrust * 0.95 + controls.pitch * 0.18 + (wingHelp - 1) * 0.12 + emergencyAltitude,
          0.18,
          1.55,
        );
        const pilotTurn = controls.turn || 0;
        const pilotPitch = controls.pitch || 0;
        const turnAmount = pilotTurn * 0.85 + emergencyTurn;
        const hasTurn = Math.abs(turnAmount) > 0.02;
        const direction = hasTurn ? Math.sign(turnAmount) : 0;
        const turnSpeed = (0.42 + thrust * 0.85) * Math.abs(turnAmount) * 0.95;
        const airspeedTarget = clamp(0.58 + thrust * 0.82 - controls.flapSetting * 0.05 - (landingMode ? 0.16 : 0), 0.22, 1.45);
        const bankTarget = clamp(pilotTurn * 0.36 + emergencyRoll, -0.43, 0.43);
        const pitchTarget = clamp(pilotPitch * 0.1 + 0.025 + emergencyPitch * 0.65, -0.18, 0.18);
        const bob = Math.sin(now * 0.004) * (landingMode ? 0.016 : 0.035);
        const gustZ = emergencyKey === "wind" ? Math.sin(now * 0.014) * 0.06 : 0;

        if (state.landingCompleteReported) {
          state.flightPhase = "parked";
          state.groundSpeed = 0;
          root.position.set(state.runwayX, 0, state.flightZ);
          easeAircraftAttitude(root, state, state.flightHeading, 0, 0, 0.08, 0.08, 0.08);
        } else if (state.flightPhase === "rollout") {
          const braking = 0.4 + (controls.gearDown ? 0.18 : 0) + controls.flapSetting * 0.08 + (1 - thrust) * 0.12;
          state.groundSpeed = Math.max(0, state.groundSpeed - dt * braking);
          state.runwayX = clamp(state.runwayX + state.groundSpeed * dt * 1.35, -3.8, 11.8);
          root.position.set(state.runwayX, 0, state.flightZ);
          easeAircraftAttitude(root, state, state.flightHeading, 0, 0.015, 0.1, 0.1, 0.12);

          if (state.groundSpeed < 0.035 && !state.landingCompleteReported) {
            state.landingCompleteReported = true;
            state.flightPhase = "parked";
            updateFlightRef.current?.({
              isFlying: false,
              landingMode: false,
              pitch: 0,
              turn: 0,
              throttle: 35,
              gearDown: true,
              flapSetting: 1,
              emergency: null,
              emergencyNotice: "降落成功！飞机在跑道上滑跑后停住了。",
            });
          }
        } else {
          if (state.flightPhase === "parked" || state.flightPhase === "landing") {
            state.flightPhase = "takeoff";
            state.runwayX = -1.85;
            state.flightZ = 0;
            state.flightHeading = 0;
            state.visualHeading = 0;
            state.visualBank = 0;
            state.visualPitch = 0;
            state.groundSpeed = Math.max(state.groundSpeed, 0.04);
            state.flightAltitude = 0;
            state.touchdownReported = false;
            state.landingCompleteReported = false;
            state.crashReported = false;
          }

          if (state.flightPhase === "takeoff") {
            const acceleration = (0.42 + thrust * 1.5 + calculate(currentDesign).thrustToWeight * 0.12 - controls.flapSetting * 0.04) * dt;
            state.groundSpeed = clamp(state.groundSpeed + acceleration, 0, 1.45);
            state.runwayX = clamp(state.runwayX + state.groundSpeed * dt * 1.65, -1.85, 1.4);
            const rotateReady = state.groundSpeed > 0.78 && state.runwayX > -0.35;
            const lift = rotateReady ? (state.groundSpeed - 0.72) * wingHelp * (0.7 + controls.flapSetting * 0.18) : 0;
            state.flightAltitude = clamp(state.flightAltitude + lift * dt * 0.75, 0, 0.48);
            state.flightZ = 0;
            root.position.set(state.runwayX, state.flightAltitude, state.flightZ);
            const takeoffPitchTarget = clamp((rotateReady ? 0.13 + pilotPitch * 0.025 : 0.015) + emergencyPitch * 0.15, -0.18, 0.18);
            easeAircraftAttitude(root, state, state.flightHeading, emergencyRoll * 0.35, takeoffPitchTarget, 0.08, 0.08, 0.08);

            if (state.flightAltitude > 0.34) {
              state.flightPhase = "climb";
            }
          } else {
            if (landingMode) {
              state.flightPhase = "manualLanding";
              const sinkRate = clamp(
                0.13 + (0.54 - thrust) * 0.54 - pilotPitch * 0.16 - controls.flapSetting * 0.035 - (wingHelp - 1) * 0.04 - emergencyAltitude * 0.45,
                -0.26,
                0.62,
              );
              state.flightAltitude = clamp(state.flightAltitude - sinkRate * dt, 0, 1.55);
            } else {
              const climbTarget = state.flightPhase === "climb" ? Math.max(0.82, targetAltitude) : targetAltitude;
              state.flightAltitude += (climbTarget - state.flightAltitude) * (state.flightPhase === "climb" ? 0.032 : 0.045);
            }

            state.groundSpeed += (airspeedTarget - state.groundSpeed) * 0.028;
            state.flightHeading += dt * turnSpeed * direction;
            state.runwayX += Math.cos(state.flightHeading) * state.groundSpeed * dt;
            state.flightZ += Math.sin(state.flightHeading) * state.groundSpeed * dt;
            root.position.set(state.runwayX, state.flightAltitude + bob, state.flightZ + gustZ);
            easeAircraftAttitude(root, state, state.flightHeading, bankTarget, pitchTarget, 0.1, 0.12, 0.1);

            if (!landingMode && state.flightPhase === "climb" && state.flightAltitude > 0.78) {
              state.flightPhase = "cruise";
            }

            if (landingMode && state.flightAltitude <= 0.026) {
              const runwayAligned = Math.abs(state.flightZ) < 0.55;
              const gearReady = controls.gearDown;
              state.flightAltitude = 0;
              root.position.set(state.runwayX, 0, state.flightZ);

              if (!runwayAligned) {
                state.flightPhase = "crash";
                state.groundSpeed = 0;
                easeAircraftAttitude(root, state, state.flightHeading, bankTarget || 0.28, -0.12, 0.35, 0.4, 0.35);

                if (!state.crashReported) {
                  state.crashReported = true;
                  updateFlightRef.current?.({
                    isFlying: false,
                    landingMode: false,
                    crashed: true,
                    pitch: 0,
                    turn: 0,
                    throttle: 0,
                    gearDown: true,
                    emergency: null,
                    emergencyNotice: "Crash：飞机落在跑道外，发生坠毁。点击重新开始，再试一次对准跑道。",
                  });
                }
                return;
              }

              state.flightPhase = "rollout";
              state.groundSpeed = clamp(state.groundSpeed, 0.28, 0.9);

              if (!state.touchdownReported) {
                state.touchdownReported = true;
                updateFlightRef.current?.({
                  pitch: 0,
                  turn: 0,
                  throttle: Math.min(controls.throttle, 28),
                  emergencyNotice: gearReady && runwayAligned
                    ? "接地成功：飞机正在跑道上滑跑，保持方向，慢慢停下。"
                    : "接地了：这次有点粗糙，下次记得对准跑道并放下起落架。",
                });
              }
            }
          }
        }
      } else {
        state.flightPhase = "parked";
        state.runwayX += (0 - state.runwayX) * 0.04;
        state.flightZ += (0 - state.flightZ) * 0.06;
        root.position.x += (state.runwayX - root.position.x) * 0.05;
        root.position.z += (state.flightZ - root.position.z) * 0.05;
        root.position.y += (Math.sin(now * 0.0015) * 0.018 - root.position.y) * 0.08;
        root.rotation.x += (0 - root.rotation.x) * 0.08;
        root.rotation.z += (0 - root.rotation.z) * 0.08;
        root.rotation.y += (state.targetRotation - root.rotation.y) * 0.08;
      }
      practiceGrid.position.x = Math.round(root.position.x / 25) * 25;
      practiceGrid.position.z = Math.round(root.position.z / 25) * 25;
      updateCameraMode(camera, root, state, controls);
      clouds.rotation.y += 0.0008;
      renderer.render(scene, camera);
    }

    resize();
    animate();
    host.addEventListener("pointerdown", onPointerDown);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerup", onPointerUp);
    host.addEventListener("pointercancel", onPointerUp);
    host.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", resize);

    sceneRef.current = state;

    return () => {
      cancelAnimationFrame(state.frame);
      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerup", onPointerUp);
      host.removeEventListener("pointercancel", onPointerUp);
      host.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", resize);
      root.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) object.material.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.design = design;
    rebuildAircraft(sceneRef.current.root, design, planeType);
  }, [design, planeType]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.flight = flight;
  }, [flight]);

  return h("div", { className: "preview-canvas", ref: hostRef });
}

function updateCameraMode(camera, root, state, controls) {
  const mode = controls.cameraMode || "chase";
  const aircraftPosition = root.position;

  if (mode === "cockpit") {
    const cockpit = root.localToWorld(new THREE.Vector3(0.18, 0.23, 0));
    const forward = root.localToWorld(new THREE.Vector3(1.35, 0.14 - (controls.pitch || 0) * 0.03, (controls.turn || 0) * 0.06));
    camera.position.copy(cockpit);
    state.cameraLook.copy(forward);
    camera.lookAt(state.cameraLook);
    return;
  }

  let targetPosition;
  let targetLook;
  let smooth = 0.055;

  if (mode === "ground") {
    targetPosition = new THREE.Vector3(2.35 * state.zoom, 0.46, 2.65 * state.zoom);
    targetLook = new THREE.Vector3(aircraftPosition.x, aircraftPosition.y + 0.22, aircraftPosition.z);
    smooth = 0.075;
  } else if (mode === "orbit") {
    targetPosition = new THREE.Vector3(2.9 * state.zoom, 1.85 * state.zoom, 5.1 * state.zoom);
    targetLook = new THREE.Vector3(aircraftPosition.x * 0.18, aircraftPosition.y * 0.2 - 0.32, aircraftPosition.z * 0.18);
    smooth = controls.isFlying ? 0.032 : 0.045;
  } else {
    if (!controls.isFlying && !controls.crashed) {
      targetPosition = root.localToWorld(new THREE.Vector3(-1.7 * state.zoom, 0.64 * state.zoom, 0.28 * state.zoom));
      targetLook = root.localToWorld(new THREE.Vector3(0.55, 0.06, 0));
    } else {
      const heading = Number.isFinite(state.visualHeading) ? state.visualHeading : state.flightHeading || 0;
      const forward = new THREE.Vector3(Math.cos(heading), 0, Math.sin(heading));
      const right = new THREE.Vector3(-Math.sin(heading), 0, Math.cos(heading));
      targetPosition = aircraftPosition.clone()
        .addScaledVector(forward, -1.85 * state.zoom)
        .addScaledVector(right, 0.16 * state.zoom)
        .add(new THREE.Vector3(0, 0.66 * state.zoom, 0));
      targetLook = aircraftPosition.clone()
        .addScaledVector(forward, 0.76)
        .add(new THREE.Vector3(0, 0.08, 0));
    }
    smooth = controls.isFlying ? 0.07 : 0.045;
  }

  camera.position.lerp(targetPosition, smooth);
  state.cameraLook.lerp(targetLook, smooth * 1.25);
  camera.lookAt(state.cameraLook);
}

function animateAircraftDetails(root, state, controls, now) {
  const gearMotion = state.gearMotion;
  const flapMotion = state.flapMotion;
  const turn = controls.turn || 0;
  const pitch = controls.pitch || 0;
  const emergencyKey = controls.crashed ? "crash" : controls.emergency?.key;
  const warningPulse = 0.45 + Math.abs(Math.sin(now * 0.012)) * 0.55;

  root.userData.gear?.forEach((gear) => {
    const upOffset = gear.userData.upOffset || 0.24;
    gear.position.y = gear.userData.downY + (1 - gearMotion) * upOffset;
    gear.position.z = gear.userData.downZ * (0.24 + gearMotion * 0.76);
    gear.rotation.set(0, 0, 0);
    gear.scale.setScalar(0.35 + gearMotion * 0.65);
    gear.visible = gearMotion > 0.04;
  });

  root.userData.flaps?.forEach((surface) => {
    surface.rotation.z = -flapMotion * 0.5;
  });

  root.userData.ailerons?.forEach((surface) => {
    surface.rotation.z = turn * 0.22 * surface.userData.side;
  });

  root.userData.elevators?.forEach((surface) => {
    surface.rotation.z = pitch * 0.22 - flapMotion * 0.05;
  });

  root.userData.rudders?.forEach((surface) => {
    surface.rotation.z = -turn * 0.16;
  });

  root.userData.warningLights?.forEach((light) => {
    light.visible = Boolean(emergencyKey);
    if (light.material) {
      light.material.opacity = emergencyKey ? warningPulse : 0;
    }
    light.scale.setScalar(0.7 + warningPulse * 0.55);
  });

  root.userData.smokePuffs?.forEach((puff, index) => {
    const active = emergencyKey === "motor" || emergencyKey === "battery" || emergencyKey === "crash";
    puff.visible = active;
    if (!active) return;
    const drift = (now * 0.00045 + index * 0.22) % 1;
    puff.position.x = puff.userData.baseX - drift * 0.65;
    puff.position.y = puff.userData.baseY + Math.sin(now * 0.003 + index) * 0.035 + drift * 0.08;
    puff.position.z = puff.userData.baseZ + Math.cos(now * 0.0025 + index) * 0.04;
    puff.scale.setScalar(0.45 + drift * 0.75);
    puff.material.opacity = (1 - drift) * (emergencyKey === "battery" ? 0.22 : emergencyKey === "crash" ? 0.55 : 0.35);
  });

  root.userData.sparks?.forEach((spark, index) => {
    const active = emergencyKey === "motor" || emergencyKey === "crash";
    spark.visible = active;
    if (!active) return;
    const flash = Math.abs(Math.sin(now * 0.028 + index * 1.7));
    spark.scale.setScalar((emergencyKey === "crash" ? 0.75 : 0.25) + flash * 0.7);
    spark.material.opacity = flash > 0.55 ? 0.85 : 0.08;
  });

  root.userData.fireballs?.forEach((fireball, index) => {
    const active = emergencyKey === "crash";
    fireball.visible = active;
    if (!active) return;
    const pulse = 0.65 + Math.abs(Math.sin(now * 0.018 + index * 0.9)) * 0.55;
    fireball.scale.setScalar(pulse * fireball.userData.baseScale);
    fireball.material.opacity = 0.55 + Math.abs(Math.sin(now * 0.022 + index)) * 0.35;
  });
}

function createRunwayScene() {
  const group = new THREE.Group();
  const runwayTop = -0.305;
  const runwayLength = 24;
  const runwayWidth = 1.36;
  const runwayCenterX = 5.2;

  const runwayMaterial = new THREE.MeshStandardMaterial({
    color: "#3f4a55",
    roughness: 0.86,
    metalness: 0,
  });
  const edgeMaterial = new THREE.MeshStandardMaterial({
    color: "#f7fbff",
    roughness: 0.76,
    metalness: 0,
  });
  const touchdownMaterial = new THREE.MeshStandardMaterial({
    color: "#ffd166",
    roughness: 0.78,
    metalness: 0,
  });
  const shoulderMaterial = new THREE.MeshStandardMaterial({
    color: "#7ccf9a",
    roughness: 0.92,
    metalness: 0,
  });
  const lightMaterial = new THREE.MeshStandardMaterial({
    color: "#dff8ff",
    emissive: "#5ecbff",
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(runwayLength, 0.018, 0.42), shoulderMaterial);
    shoulder.position.set(runwayCenterX, runwayTop - 0.02, side * (runwayWidth * 0.5 + 0.24));
    shoulder.receiveShadow = true;
    group.add(shoulder);
  });

  const runway = new THREE.Mesh(new THREE.BoxGeometry(runwayLength, 0.03, runwayWidth), runwayMaterial);
  runway.position.set(runwayCenterX, runwayTop - 0.015, 0);
  runway.receiveShadow = true;
  group.add(runway);

  [-1, 1].forEach((side) => {
    const edgeZ = side * (runwayWidth * 0.5 - 0.04);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(runwayLength - 0.25, 0.012, 0.035), edgeMaterial);
    edge.position.set(runwayCenterX, runwayTop + 0.01, edgeZ);
    group.add(edge);
  });

  for (let x = runwayCenterX - runwayLength / 2 + 1.2; x < runwayCenterX + runwayLength / 2 - 1; x += 0.95) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.055), edgeMaterial);
    dash.position.set(x, runwayTop + 0.016, 0);
    group.add(dash);
  }

  [-4.9, 13.6].forEach((x) => {
    [-0.36, -0.12, 0.12, 0.36].forEach((z) => {
      const threshold = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.014, 0.08), edgeMaterial);
      threshold.position.set(x, runwayTop + 0.017, z);
      group.add(threshold);
    });
  });

  [0.7, 1.35, 2.0].forEach((x) => {
    [-0.28, 0.28].forEach((z) => {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.015, 0.06), touchdownMaterial);
      marker.position.set(x, runwayTop + 0.018, z);
      group.add(marker);
    });
  });

  addRunwayNumber(group, "09", -5.8, runwayTop + 0.021);
  addRunwayNumber(group, "27", 14.5, runwayTop + 0.021);

  for (let x = runwayCenterX - runwayLength / 2 + 0.8; x <= runwayCenterX + runwayLength / 2 - 0.8; x += 1.35) {
    [-1, 1].forEach((side) => {
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), lightMaterial);
      light.position.set(x, runwayTop + 0.045, side * (runwayWidth * 0.5 + 0.13));
      group.add(light);
    });
  }

  return group;
}

function addRunwayNumber(group, text, x, y) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#f7fbff";
  context.font = "900 78px Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvas.width / 2, canvas.height / 2 + 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const number = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.48), material);
  number.rotation.x = -Math.PI / 2;
  number.position.set(x, y, 0);
  group.add(number);
}

function createCloudField() {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.8,
    metalness: 0,
    transparent: true,
    opacity: 0.85,
  });

  [
    [-3.2, 1.65, -2.5, 0.24],
    [2.7, 1.85, -2.8, 0.22],
    [-2.3, 2.05, -3.2, 0.18],
  ].forEach(([x, y, z, scale]) => {
    const cloud = new THREE.Group();
    for (let index = 0; index < 4; index += 1) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(scale * (0.7 + index * 0.1), 16, 12), material);
      puff.position.set((index - 1.4) * scale * 0.8, Math.sin(index) * scale * 0.25, 0);
      cloud.add(puff);
    }
    cloud.position.set(x, y, z);
    group.add(cloud);
  });

  return group;
}

function rebuildAircraft(root, design, planeType) {
  while (root.children.length) {
    const child = root.children.pop();
    child.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) object.material.dispose();
    });
  }

  root.userData.propellers = [];
  root.userData.gear = [];
  root.userData.flaps = [];
  root.userData.ailerons = [];
  root.userData.elevators = [];
  root.userData.rudders = [];
  root.userData.warningLights = [];
  root.userData.smokePuffs = [];
  root.userData.sparks = [];
  root.userData.fireballs = [];

  const bodyColor = new THREE.Color(planeType.color).lerp(new THREE.Color("#526372"), 0.28);
  const accentColor = new THREE.Color(planeType.accent).lerp(new THREE.Color("#dbe2e8"), 0.25);
  const body = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.62,
    metalness: design.planeType === "airliner" ? 0.22 : 0.08,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.5,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: "#16324f",
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.82,
  });
  const dark = new THREE.MeshStandardMaterial({ color: "#2d3142", roughness: 0.55 });
  const stripe = new THREE.MeshStandardMaterial({ color: "#f7fbff", roughness: 0.72, metalness: 0.04 });

  const length = design.fuselageLength;
  const radius = clamp(0.08 + design.aircraftWeight * 0.018, 0.08, 0.18);

  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 16, 28), body);
  fuselage.rotation.z = Math.PI / 2;
  fuselage.castShadow = true;
  root.add(fuselage);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.03, radius * 2.8, 24), body);
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = length / 2 + radius * 1.35;
  root.add(nose);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.05, 24, 12), glass);
  canopy.scale.set(1.25, 0.55, 0.75);
  canopy.position.set(length * 0.08, radius * 0.92, 0);
  root.add(canopy);

  [-1, 1].forEach((side) => {
    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(length * 0.66, 0.018, 0.018), stripe);
    sideStripe.position.set(-length * 0.04, radius * 0.18, side * radius * 0.92);
    root.add(sideStripe);
  });

  const bellyLine = new THREE.Mesh(new THREE.BoxGeometry(length * 0.58, 0.014, 0.014), dark);
  bellyLine.position.set(-length * 0.05, -radius * 0.76, 0);
  root.add(bellyLine);

  addMainWings(root, design, accent);
  addTail(root, design, accent, body);
  addMotor(root, design, dark, planeType);
  addLandingGear(root, length, radius, dark);
  addEmergencyEffects(root, length, radius);

  if (design.planeType === "airliner") {
    addAirlinerDetails(root, design, dark, body);
  }

  if (design.planeType === "fighter") {
    addFighterDetails(root, design, accent, dark);
  }

  if (design.planeType === "biplane") {
    addBiplaneStruts(root, design, dark);
  }
}

function addMainWings(root, design, material) {
  const span = design.wingspan;
  const chord = design.wingChord;
  const sweep = design.planeType === "fighter" ? 0.22 : design.planeType === "airliner" ? 0.12 : 0.03;
  const thickness = design.planeType === "fighter" ? 0.035 : 0.045;
  const yBase = design.planeType === "biplane" ? 0.13 : 0;

  const upperWing = createWingMesh(span, chord, thickness, sweep, material);
  upperWing.position.set(0.03, yBase, 0);
  upperWing.castShadow = true;
  root.add(upperWing);

  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(chord * 0.16, thickness * 0.62, span * 0.2), material);
    flap.position.set(-chord * 0.36, yBase - thickness * 0.9, side * span * 0.18);
    flap.userData.side = side;
    root.userData.flaps.push(flap);
    root.add(flap);

    const aileron = new THREE.Mesh(new THREE.BoxGeometry(chord * 0.14, thickness * 0.55, span * 0.18), material);
    aileron.position.set(-chord * 0.39, yBase - thickness * 0.9, side * span * 0.39);
    aileron.userData.side = side;
    root.userData.ailerons.push(aileron);
    root.add(aileron);
  });

  if (design.planeType === "biplane") {
    const lowerWing = createWingMesh(span * 0.98, chord * 0.92, thickness, 0.01, material);
    lowerWing.position.set(0.03, -0.2, 0);
    root.add(lowerWing);
  }
}

function createWingMesh(span, chord, thickness, sweep, material) {
  const half = span / 2;
  const leadingRoot = chord / 2;
  const trailingRoot = -chord / 2;
  const leadingTip = leadingRoot - sweep;
  const trailingTip = trailingRoot - sweep * 0.45;
  const shape = new THREE.Shape();

  shape.moveTo(leadingRoot, 0);
  shape.lineTo(leadingTip, half);
  shape.lineTo(trailingTip, half);
  shape.lineTo(trailingRoot, 0);
  shape.lineTo(trailingTip, -half);
  shape.lineTo(leadingTip, -half);
  shape.lineTo(leadingRoot, 0);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.25,
    bevelSize: thickness * 0.2,
    bevelSegments: 1,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, -thickness / 2, 0);
  return new THREE.Mesh(geometry, material);
}

function addTail(root, design, tailMaterial, bodyMaterial) {
  const tailX = -design.fuselageLength / 2;
  const tailSpan = design.tailSize;
  const tailChord = clamp(design.wingChord * 0.55, 0.08, 0.22);
  const horizontalTail = createWingMesh(tailSpan, tailChord, 0.03, 0.02, tailMaterial);
  horizontalTail.position.set(tailX - tailChord * 0.15, 0.05, 0);
  root.add(horizontalTail);

  const elevator = new THREE.Mesh(new THREE.BoxGeometry(tailChord * 0.38, 0.018, tailSpan * 0.75), tailMaterial);
  elevator.position.set(tailX - tailChord * 0.42, 0.025, 0);
  root.userData.elevators.push(elevator);
  root.add(elevator);

  const finGeometry = new THREE.BufferGeometry();
  const finHeight = design.verticalTailSize;
  const finRoot = clamp(design.wingChord * 0.5, 0.08, 0.22);
  const vertices = new Float32Array([
    tailX - finRoot * 0.35,
    0.05,
    0,
    tailX - finRoot,
    finHeight,
    0,
    tailX + finRoot * 0.2,
    0.05,
    0,
  ]);
  finGeometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  finGeometry.setIndex([0, 1, 2]);
  finGeometry.computeVertexNormals();
  const fin = new THREE.Mesh(finGeometry, tailMaterial);
  fin.material.side = THREE.DoubleSide;
  root.add(fin);

  const rudder = new THREE.Mesh(new THREE.BoxGeometry(finRoot * 0.24, finHeight * 0.48, 0.018), tailMaterial);
  rudder.position.set(tailX - finRoot * 0.68, finHeight * 0.48, 0);
  root.userData.rudders.push(rudder);
  root.add(rudder);

  const tailCap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), bodyMaterial);
  tailCap.position.set(tailX - finRoot * 0.2, 0.04, 0);
  root.add(tailCap);
}

function addMotor(root, design, material, planeType) {
  const thrustScale = clamp(design.motorThrust / 55, 0.12, 1);
  const propRadius = 0.12 + thrustScale * 0.11;
  const frontX = design.fuselageLength / 2 + 0.18;
  const propeller = new THREE.Group();

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(propRadius * 0.18, propRadius * 0.18, 0.08, 18), material);
  hub.rotation.z = Math.PI / 2;
  propeller.add(hub);

  if (design.planeType !== "airliner") {
    const bladeGeometry = new THREE.BoxGeometry(0.018, propRadius * 1.9, 0.035);
    const bladeA = new THREE.Mesh(bladeGeometry, material);
    bladeA.position.x = 0.045;
    const bladeB = bladeA.clone();
    bladeB.rotation.x = Math.PI / 2;
    propeller.add(bladeA, bladeB);
  }

  propeller.position.x = frontX;
  root.userData.propellers.push(propeller);
  root.add(propeller);
}

function addLandingGear(root, length, radius, material) {
  const gearY = -radius - 0.13;
  [-0.22, 0.22].forEach((z) => {
    const gear = new THREE.Group();
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10), material);
    strut.position.set(0, 0.08, 0);
    gear.add(strut);

    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 18), material);
    wheel.position.set(0, -0.02, 0);
    gear.add(wheel);

    gear.position.set(length * 0.1, gearY, z);
    gear.userData = { downY: gearY, downZ: z, side: z > 0 ? 1 : -1, upOffset: 0.24 };
    root.userData.gear.push(gear);
    root.add(gear);
  });

  const noseGear = new THREE.Group();
  const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 10), material);
  noseStrut.position.set(0, 0.06, 0);
  noseGear.add(noseStrut);

  const noseWheel = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 18), material);
  noseWheel.position.set(0, -0.01, 0);
  noseGear.add(noseWheel);
  noseGear.position.set(length * 0.39, gearY + 0.015, 0);
  noseGear.userData = { downY: gearY + 0.015, downZ: 0, side: 1, upOffset: 0.2 };
  root.userData.gear.push(noseGear);
  root.add(noseGear);
}

function addEmergencyEffects(root, length, radius) {
  const warningMaterial = new THREE.MeshBasicMaterial({
    color: "#ff3b30",
    transparent: true,
    opacity: 0,
  });
  const smokeMaterial = new THREE.MeshStandardMaterial({
    color: "#6b7280",
    roughness: 0.95,
    transparent: true,
    opacity: 0,
  });
  const sparkMaterial = new THREE.MeshBasicMaterial({
    color: "#ffb703",
    transparent: true,
    opacity: 0,
  });
  const fireMaterials = ["#ff3b30", "#ff7a18", "#ffd166"].map((color) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
    }),
  );

  [
    [length * 0.08, radius * 1.35, 0],
    [-length * 0.34, radius * 0.95, 0.12],
    [-length * 0.34, radius * 0.95, -0.12],
  ].forEach(([x, y, z]) => {
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), warningMaterial.clone());
    light.position.set(x, y, z);
    light.visible = false;
    root.userData.warningLights.push(light);
    root.add(light);
  });

  for (let index = 0; index < 6; index += 1) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), smokeMaterial.clone());
    puff.userData = {
      baseX: length * 0.52,
      baseY: radius * 0.08 + index * 0.005,
      baseZ: (index - 2.5) * 0.018,
    };
    puff.position.set(puff.userData.baseX, puff.userData.baseY, puff.userData.baseZ);
    puff.visible = false;
    root.userData.smokePuffs.push(puff);
    root.add(puff);
  }

  for (let index = 0; index < 4; index += 1) {
    const spark = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.08, 5), sparkMaterial.clone());
    spark.rotation.z = Math.PI / 2;
    spark.position.set(length * 0.55, radius * 0.02 + index * 0.015, (index - 1.5) * 0.035);
    spark.visible = false;
    root.userData.sparks.push(spark);
    root.add(spark);
  }

  [
    [length * 0.1, radius * 0.25, 0, 1.1],
    [length * 0.38, radius * 0.08, 0.1, 0.85],
    [-length * 0.18, radius * 0.06, -0.12, 0.7],
  ].forEach(([x, y, z, scale], index) => {
    const fireball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12), fireMaterials[index % fireMaterials.length].clone());
    fireball.position.set(x, y, z);
    fireball.userData.baseScale = scale;
    fireball.visible = false;
    root.userData.fireballs.push(fireball);
    root.add(fireball);
  });
}

function addAirlinerDetails(root, design, dark, body) {
  [-1, 1].forEach((side) => {
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 20), body);
    engine.rotation.z = Math.PI / 2;
    engine.position.set(0.06, -0.13, side * design.wingspan * 0.27);
    root.add(engine);

    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 18), dark);
    intake.rotation.y = Math.PI / 2;
    intake.position.set(0.15, -0.13, side * design.wingspan * 0.27);
    root.add(intake);
  });
}

function addFighterDetails(root, design, accent, dark) {
  [-1, 1].forEach((side) => {
    const finGeometry = new THREE.ConeGeometry(0.06, design.verticalTailSize * 0.85, 3);
    const fin = new THREE.Mesh(finGeometry, accent);
    fin.rotation.z = -0.35 * side;
    fin.position.set(-design.fuselageLength * 0.36, design.verticalTailSize * 0.35, side * 0.12);
    root.add(fin);
  });

  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.08, 20), dark);
  exhaust.rotation.z = Math.PI / 2;
  exhaust.position.x = -design.fuselageLength / 2 - 0.08;
  root.add(exhaust);
}

function addBiplaneStruts(root, design, material) {
  [-1, 1].forEach((side) => {
    [-0.24, 0.24].forEach((x) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), material);
      strut.position.set(x, -0.035, side * design.wingspan * 0.32);
      strut.rotation.x = 0.16 * side;
      root.add(strut);
    });
  });
}

ReactDOM.createRoot(document.getElementById("root")).render(h(App));
