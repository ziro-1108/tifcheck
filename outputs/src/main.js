import { createApp, computed, ref } from "vue/dist/vue.esm-bundler.js";
import "./styles.css";

const icons = {
  dashboard:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/></svg>',
  upload:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M20 16.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5"/></svg>',
  file:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  play:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  plus:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
  image:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4-4L5 21"/></svg>',
};

const statusCopy = {
  queued: "대기",
  converting: "TIF 변환 중",
  inspecting: "불량 검사 중",
  done: "검사 완료",
  error: "오류",
};

const MAX_CONCURRENT_API_CALLS = 5;

const dashboardMetrics = [
  { label: "오늘 검사", value: "1,284", delta: "+12.4%", caption: "전일 동일 시간 대비" },
  { label: "정상 판정", value: "94.8%", delta: "+1.2%", caption: "최근 6시간 평균" },
  { label: "불량 검출", value: "67", delta: "-8.6%", caption: "critical 9건 포함" },
  { label: "평균 처리", value: "2.8s", delta: "-0.4s", caption: "파일당 end-to-end" },
];

const defectBreakdown = [
  { name: "particle", count: 26, percent: 39, severity: "high" },
  { name: "scratch", count: 18, percent: 27, severity: "medium" },
  { name: "contamination", count: 14, percent: 21, severity: "medium" },
  { name: "focus_shift", count: 9, percent: 13, severity: "low" },
];

const weeklyBars = [
  { day: "월", value: 62, defects: 8 },
  { day: "화", value: 74, defects: 11 },
  { day: "수", value: 48, defects: 6 },
  { day: "목", value: 86, defects: 14 },
  { day: "금", value: 72, defects: 9 },
  { day: "토", value: 38, defects: 4 },
  { day: "일", value: 44, defects: 5 },
];

const lineStatus = [
  { name: "TEM-01", wafer: "LOT-A19", status: "검사 중", health: 96, queue: 18 },
  { name: "TEM-02", wafer: "LOT-B07", status: "대기", health: 91, queue: 7 },
  { name: "TEM-03", wafer: "LOT-C44", status: "주의", health: 78, queue: 22 },
];

const recentInspections = [
  { id: "TQA-240618-1284", lot: "LOT-A19", className: "normal", possibility: 98, time: "22:41" },
  { id: "TQA-240618-1283", lot: "LOT-C44", className: "particle", possibility: 87, time: "22:39" },
  { id: "TQA-240618-1282", lot: "LOT-A19", className: "normal", possibility: 96, time: "22:37" },
  { id: "TQA-240618-1281", lot: "LOT-B07", className: "scratch", possibility: 82, time: "22:35" },
  { id: "TQA-240618-1280", lot: "LOT-C44", className: "normal", possibility: 94, time: "22:32" },
];

const modelSummary = [
  { label: "Model", value: "Flash" },
  { label: "Version", value: "v2.7.1" },
  { label: "Avg Confidence", value: "96.2%" },
  { label: "Concurrent API", value: "5" },
];

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fileExt(fileName) {
  return fileName.split(".").pop()?.toLowerCase() || "";
}

function isTif(fileName) {
  return ["tif", "tiff"].includes(fileExt(fileName));
}

function formatBytes(bytes) {
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(unit ? 1 : 0)} ${units[unit]}`;
}

function seededNumber(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function makeSemThumbnail(seedText, topClass) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const seed = seededNumber(seedText);
  const image = ctx.createImageData(512, 512);

  for (let y = 0; y < 512; y += 1) {
    for (let x = 0; x < 512; x += 1) {
      const i = (y * 512 + x) * 4;
      const wave = Math.sin((x + seed % 91) * 0.035) + Math.cos((y + seed % 47) * 0.028);
      const grain = ((x * 37 + y * 19 + seed) % 53) - 26;
      const vignette = Math.hypot(x - 256, y - 256) / 5.2;
      const value = Math.max(18, Math.min(236, 128 + wave * 34 + grain - vignette * 0.2));
      image.data[i] = value;
      image.data[i + 1] = value + 4;
      image.data[i + 2] = value + 8;
      image.data[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = "#ffffff";
  for (let i = 0; i < 16; i += 1) {
    const cx = (seed * (i + 3) * 17) % 512;
    const cy = (seed * (i + 7) * 23) % 512;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18 + (seed % 42), 5 + ((seed + i) % 20), (seed + i) % 360, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (topClass !== "normal") {
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = topClass === "scratch" ? "#f6d365" : "#ff7a7a";
    ctx.lineWidth = topClass === "scratch" ? 5 : 3;
    ctx.beginPath();
    if (topClass === "scratch") {
      ctx.moveTo(78 + (seed % 40), 88);
      ctx.bezierCurveTo(190, 180, 274, 226, 438, 416);
    } else {
      const centerX = 178 + (seed % 164);
      const centerY = 148 + (seed % 188);
      ctx.arc(centerX, centerY, 34 + (seed % 28), 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(13, 17, 20, 0.7)";
  ctx.fillRect(22, 456, 168, 28);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 14px system-ui";
  ctx.fillText("TQA 512px JPG", 34, 475);
  return canvas.toDataURL("image/jpeg", 0.86);
}

async function mockConvertToTif(item) {
  await wait(500 + Math.random() * 650);
  return {
    fileName: item.file.name.replace(/\.[^.]+$/, ".tif"),
    mime: "image/tiff",
  };
}

async function mockInspect(item) {
  await wait(650 + Math.random() * 950);
  const classes = ["normal", "particle", "scratch", "contamination", "focus_shift"];
  const seed = seededNumber(item.name);
  const topClass = seed % 5 === 0 ? classes[1 + (seed % 4)] : "normal";
  const topPossibility = topClass === "normal" ? 0.91 + (seed % 8) / 100 : 0.74 + (seed % 18) / 100;
  const remaining = Math.max(0.01, 1 - topPossibility);
  const others = classes
    .filter((name) => name !== topClass)
    .map((name, index) => ({
      class: name,
      possibility: Number(((remaining / 4) * (0.75 + ((seed + index) % 9) / 20)).toFixed(3)),
    }));

  return {
    model: "Flash",
    top_class: topClass,
    top_possibility: Number(topPossibility.toFixed(3)),
    classes: [
      { class: topClass, possibility: Number(topPossibility.toFixed(3)) },
      ...others,
    ].sort((a, b) => b.possibility - a.possibility),
    inspected_image_jpg: makeSemThumbnail(item.name, topClass),
  };
}

createApp({
  setup() {
    const activePage = ref("upload");
    const isDragging = ref(false);
    const files = ref([]);
    const fileInput = ref(null);
    const isRunning = ref(false);

    const counts = computed(() => ({
      total: files.value.length,
      queued: files.value.filter((item) => item.status === "queued").length,
      done: files.value.filter((item) => item.status === "done").length,
      defects: files.value.filter((item) => item.result && item.result.top_class !== "normal").length,
    }));

    const latestResult = computed(() =>
      [...files.value].reverse().find((item) => item.result)?.result || null,
    );

    const canStart = computed(
      () => files.value.length > 0 && !isRunning.value && files.value.some((item) => item.status !== "done"),
    );

    function addFiles(fileList) {
      const next = Array.from(fileList).slice(0, 20 - files.value.length).map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
        file,
        name: file.name,
        size: formatBytes(file.size),
        ext: fileExt(file.name).toUpperCase() || "FILE",
        needsConversion: !isTif(file.name),
        status: "queued",
        progress: 0,
        convertedName: isTif(file.name) ? file.name : "",
        result: null,
        error: "",
      }));
      files.value.push(...next);
    }

    function onDrop(event) {
      isDragging.value = false;
      addFiles(event.dataTransfer.files);
    }

    function removeFile(id) {
      files.value = files.value.filter((item) => item.id !== id);
    }

    function clearDone() {
      files.value = files.value.filter((item) => item.status !== "done");
    }

    async function processItem(item) {
      try {
        item.result = null;
        item.error = "";
        item.progress = 12;
        if (item.needsConversion) {
          item.status = "converting";
          const converted = await mockConvertToTif(item);
          item.convertedName = converted.fileName;
          item.progress = 48;
        } else {
          item.convertedName = item.file.name;
          item.progress = 36;
        }

        item.status = "inspecting";
        item.progress = 72;
        const result = await mockInspect(item);
        item.result = result;
        item.status = "done";
        item.progress = 100;
      } catch (error) {
        item.status = "error";
        item.error = error.message || "처리 중 문제가 발생했습니다.";
        item.progress = 100;
      }
    }

    async function startInspection() {
      if (!canStart.value) return;
      isRunning.value = true;

      try {
        const queue = files.value.filter((item) => item.status !== "done");
        let nextIndex = 0;
        const workerCount = Math.min(MAX_CONCURRENT_API_CALLS, queue.length);

        async function runWorker() {
          while (nextIndex < queue.length) {
            const item = queue[nextIndex];
            nextIndex += 1;
            await processItem(item);
          }
        }

        await Promise.all(Array.from({ length: workerCount }, runWorker));
      } finally {
        isRunning.value = false;
      }
    }

    return {
      activePage,
      canStart,
      clearDone,
      counts,
      dashboardMetrics,
      defectBreakdown,
      fileInput,
      files,
      icons,
      isDragging,
      isRunning,
      latestResult,
      onDrop,
      removeFile,
      startInspection,
      lineStatus,
      modelSummary,
      recentInspections,
      statusCopy,
      weeklyBars,
      addFiles,
    };
  },
  template: `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark">TQA</div>
          <div>
            <p class="brand-title">TEM Quality</p>
            <p class="brand-subtitle">Assessment Console</p>
          </div>
        </div>

        <nav class="nav" aria-label="Primary">
          <button :class="{ active: activePage === 'dashboard' }" @click="activePage = 'dashboard'">
            <span class="nav-icon" v-html="icons.dashboard"></span>
            Dashboard
          </button>
          <button :class="{ active: activePage === 'upload' }" @click="activePage = 'upload'">
            <span class="nav-icon" v-html="icons.upload"></span>
            Upload
          </button>
        </nav>

        <div class="sidebar-footer">
          <strong>Flash Model</strong>
          <span>Mock API mode. 실제 API endpoint 연결 전까지 데모 흐름을 재현합니다.</span>
        </div>
      </aside>

      <main class="main">
        <header class="topbar">
          <div>
            <p class="eyebrow">TEM Quality Assessment</p>
            <h1>{{ activePage === 'dashboard' ? '검사 운영 현황' : '이미지 업로드 및 불량 검사' }}</h1>
          </div>
          <div class="operator">
            <div class="avatar">OP</div>
            <span>Demo Operator</span>
          </div>
        </header>

        <section v-if="activePage === 'dashboard'" class="page">
          <div class="metrics">
            <article v-for="metric in dashboardMetrics" :key="metric.label" class="metric-card enhanced">
              <div>
                <span>{{ metric.label }}</span>
                <strong>{{ metric.value }}</strong>
              </div>
              <div>
                <small :class="{ negative: metric.delta.startsWith('-') }">{{ metric.delta }}</small>
                <em>{{ metric.caption }}</em>
              </div>
            </article>
          </div>

          <div class="dashboard-grid">
            <article class="panel chart-panel">
              <div class="panel-header">
                <div>
                  <h2>주간 처리량</h2>
                  <p>검사 완료 수량과 불량 검출 흐름</p>
                </div>
                <div class="segmented-control">
                  <button class="active">7D</button>
                  <button>30D</button>
                </div>
              </div>
              <div class="chart" aria-label="Weekly inspection chart">
                <div v-for="bar in weeklyBars" :key="bar.day" class="bar" :style="{ height: bar.value + '%' }">
                  <strong>{{ bar.value }}</strong>
                  <i :style="{ height: Math.max(12, bar.defects * 4) + 'px' }"></i>
                  <span>{{ bar.day }}</span>
                </div>
              </div>
            </article>

            <article class="panel">
              <div class="panel-header compact">
                <div>
                  <h2>불량 Class</h2>
                  <p>최근 24시간 분포</p>
                </div>
              </div>
              <div class="defect-list">
                <div v-for="item in defectBreakdown" :key="item.name" class="defect-item">
                  <div>
                    <div class="defect-title">
                      <strong>{{ item.name }}</strong>
                      <span>{{ item.count }}건</span>
                    </div>
                    <div class="defect-meter" :class="item.severity">
                      <span :style="{ width: item.percent + '%' }"></span>
                    </div>
                  </div>
                  <strong>{{ item.percent }}%</strong>
                </div>
              </div>
            </article>
          </div>

          <div class="dashboard-lower-grid">
            <article class="panel model-panel">
              <div class="panel-header compact">
                <div>
                  <h2>Model Health</h2>
                  <p>Flash API 운영 상태</p>
                </div>
                <span class="live-pill">Live</span>
              </div>
              <div class="health-score">
                <div class="score-ring">
                  <span>98</span>
                </div>
                <div>
                  <strong>정상 운영</strong>
                  <p>최근 15분 오류율 0.3%, p95 latency 3.4s</p>
                </div>
              </div>
              <div class="model-grid">
                <div v-for="item in modelSummary" :key="item.label">
                  <span>{{ item.label }}</span>
                  <strong>{{ item.value }}</strong>
                </div>
              </div>
            </article>

            <article class="panel recent-panel">
              <div class="panel-header compact">
                <div>
                  <h2>최근 검사</h2>
                  <p>실시간 판정 이력</p>
                </div>
              </div>
              <div class="inspection-table">
                <div v-for="row in recentInspections" :key="row.id" class="inspection-row">
                  <span>{{ row.time }}</span>
                  <strong>{{ row.lot }}</strong>
                  <span>{{ row.id }}</span>
                  <mark :class="{ defect: row.className !== 'normal' }">{{ row.className }}</mark>
                  <b>{{ row.possibility }}%</b>
                </div>
              </div>
            </article>

            <article class="panel line-panel">
              <div class="panel-header compact">
                <div>
                  <h2>장비 Queue</h2>
                  <p>TEM 라인별 검사 대기 상태</p>
                </div>
              </div>
              <div class="line-list">
                <div v-for="line in lineStatus" :key="line.name" class="line-item">
                  <div>
                    <strong>{{ line.name }}</strong>
                    <span>{{ line.wafer }} · {{ line.status }}</span>
                  </div>
                  <div class="line-health">
                    <div class="line-meter">
                      <span :style="{ width: line.health + '%' }"></span>
                    </div>
                    <b>{{ line.queue }}</b>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section v-else class="page">
          <div class="upload-layout">
            <div>
              <label
                class="dropzone"
                :class="{ dragging: isDragging }"
                @dragover.prevent="isDragging = true"
                @dragleave.prevent="isDragging = false"
                @drop.prevent="onDrop"
              >
                <input ref="fileInput" type="file" multiple @change="addFiles($event.target.files); $event.target.value = ''" />
                <div class="dropzone-content">
                  <div class="dropzone-icon" v-html="icons.upload"></div>
                  <p>TEM 이미지 파일을 드래그 앤 드랍</p>
                  <span>TIF/TIFF는 바로 검사하고, 그 외 확장자는 TIF 변환 후 Flash 모델로 검사합니다. 최대 20개까지 등록됩니다.</span>
                  <div class="dropzone-actions">
                    <button type="button" class="secondary-button" @click.prevent="fileInput.click()">
                      <span class="button-icon" v-html="icons.plus"></span>
                      파일 선택
                    </button>
                    <button type="button" class="primary-button" :disabled="!canStart" @click.prevent="startInspection">
                      <span class="button-icon" v-html="icons.play"></span>
                      검사 시작
                    </button>
                  </div>
                </div>
              </label>

              <div class="toolbar">
                <div class="summary-chips">
                  <span class="chip">전체 <strong>{{ counts.total }}</strong></span>
                  <span class="chip">대기 <strong>{{ counts.queued }}</strong></span>
                  <span class="chip">완료 <strong>{{ counts.done }}</strong></span>
                  <span class="chip">불량 <strong>{{ counts.defects }}</strong></span>
                </div>
                <button class="secondary-button" :disabled="counts.done === 0 || isRunning" @click="clearDone">
                  완료 항목 정리
                </button>
              </div>

              <div v-if="files.length" class="file-list">
                <article v-for="item in files" :key="item.id" class="file-row">
                  <div class="thumb-wrap">
                    <img v-if="item.result" class="thumb" :src="item.result.inspected_image_jpg" :alt="item.name" />
                    <span v-else class="thumb-placeholder" v-html="icons.image"></span>
                    <div v-if="item.result" class="preview-popover">
                      <img :src="item.result.inspected_image_jpg" :alt="item.name + ' preview'" />
                      <div class="class-badge">{{ item.result.top_class }} · {{ Math.round(item.result.top_possibility * 100) }}%</div>
                    </div>
                  </div>

                  <div class="file-main">
                    <div class="file-name" :title="item.name">{{ item.name }}</div>
                    <div class="file-meta">
                      <span>{{ item.size }}</span>
                      <span>{{ item.ext }}</span>
                      <span>{{ item.needsConversion ? 'TIF 변환 필요' : '원본 TIF' }}</span>
                      <span v-if="item.convertedName">→ {{ item.convertedName }}</span>
                    </div>
                    <div class="progress" :style="{ '--progress': item.progress + '%' }">
                      <span></span>
                    </div>
                  </div>

                  <div class="status-panel">
                    <div class="status-pill" :class="{ done: item.status === 'done', error: item.status === 'error' }">
                      {{ statusCopy[item.status] }}
                    </div>
                    <div v-if="item.result" class="classification">
                      <div
                        v-for="row in item.result.classes.slice(0, 3)"
                        :key="row.class"
                        class="class-line"
                        :class="{ defect: row.class !== 'normal' }"
                      >
                        <span>{{ row.class }}</span>
                        <div class="class-meter" :style="{ '--meter': Math.round(row.possibility * 100) + '%' }">
                          <span></span>
                        </div>
                        <strong>{{ Math.round(row.possibility * 100) }}%</strong>
                      </div>
                    </div>
                  </div>

                  <button class="ghost-button" title="삭제" :disabled="isRunning" @click="removeFile(item.id)">
                    <span class="button-icon" v-html="icons.trash"></span>
                  </button>
                </article>
              </div>

              <div v-else class="empty-state">
                검사할 파일을 올리면 이곳에 처리 상태, 변환 여부, 검사 결과 썸네일이 표시됩니다.
              </div>
            </div>

            <aside class="side-stack">
              <article class="panel">
                <h2>처리 Pipeline</h2>
                <div class="pipeline">
                  <div class="pipeline-step">
                    <div class="step-num">1</div>
                    <div>
                      <p>확장자 확인</p>
                      <span>TIF/TIFF 여부를 판단해 변환 API 호출 필요성을 결정합니다.</span>
                    </div>
                  </div>
                  <div class="pipeline-step">
                    <div class="step-num">2</div>
                    <div>
                      <p>TIF 변환</p>
                      <span>비 TIF 파일은 변환 API에서 TIF를 받은 뒤 검사 큐로 이동합니다.</span>
                    </div>
                  </div>
                  <div class="pipeline-step">
                    <div class="step-num">3</div>
                    <div>
                      <p>불량 검사</p>
                      <span>Flash 모델 응답과 Class별 possibility를 화면에 표시합니다.</span>
                    </div>
                  </div>
                </div>
              </article>

              <article class="panel result-card">
                <h2>최근 응답</h2>
                <template v-if="latestResult">
                  <div class="result-row"><span>model</span><strong>{{ latestResult.model }}</strong></div>
                  <div class="result-row"><span>top_class</span><strong :class="latestResult.top_class === 'normal' ? 'risk-normal' : 'risk-defect'">{{ latestResult.top_class }}</strong></div>
                  <div class="result-row"><span>top_possibility</span><strong>{{ latestResult.top_possibility }}</strong></div>
                </template>
                <p v-else class="file-meta">검사가 완료되면 API 응답 요약이 여기에 표시됩니다.</p>
              </article>
            </aside>
          </div>
        </section>
      </main>
    </div>
  `,
}).mount("#app");
