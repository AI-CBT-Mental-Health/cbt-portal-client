# EPIC 1 — AI Matching & Onboarding

> Tài liệu thiết kế & lý do chọn phương pháp cho module `features/matching/`.
> Phạm vi: US1.1 (Onboarding) + US1.2 (AI đề xuất therapist).
> Phiên bản: `0.1.0` — branch `feature/epic-1-ai-matching-onboarding`.

---

## 1. Bối cảnh & mục tiêu

### Vấn đề

Bệnh nhân sau khi đăng nhập cần được **sàng lọc nhanh** (PHQ-9) và **ghép với therapist phù hợp**.
Hiện tại:

- BE chưa sẵn sàng → cần mock để demo UX flow.
- Ngay cả khi BE có, FE vẫn cần **fallback scoring** để chạy offline/dev/test.

### Mục tiêu US1.1 (Onboarding)

Thu thập đủ 3 nhóm dữ liệu tối thiểu để chấm matching:

1. **Nhân khẩu học**: giới tính, ngày sinh, thời gian triệu chứng (tháng).
2. **Sàng lọc lâm sàng**: bộ câu hỏi PHQ-9 (chuẩn quốc tế).
3. **(Optional)**: giới tính ưa thích của therapist.

### Mục tiêu US1.2 (AI Recommendations)

- Trả về **danh sách therapist** đã sắp xếp theo **match score 0-100**.
- Mỗi therapist kèm **breakdown** để user thấy lý do được gợi ý.
- Nếu PHQ-9 câu 9 > 0 → **risk flag** → hiển thị crisis banner + warn toast.

---

## 2. Phương pháp đã chọn

### 2.1 PHQ-9: chọn bộ câu hỏi chuẩn y khoa

| Tiêu chí | Phương án | Lý do |
|----------|-----------|-------|
| Công cụ sàng lọc | **PHQ-9** (Spitzer et al. 1999) | Chuẩn quốc tế, 9 câu, 4 mức, có ngưỡng severity rõ ràng (0-4 / 5-9 / 10-14 / 15-27). Được Bộ Y tế VN khuyến nghị. |
| Ngôn ngữ | **Tiếng Việt** (dịch) | User base chính là Việt Nam. Dịch sát nghĩa, giữ nguyên cấu trúc Likert 0-3. |
| Cách chấm | **BE tính, FE chỉ gửi raw answers** | Theo plan dòng 62 — BE có clinical context tốt hơn, FE không nên tự ý "chẩn đoán". |
| Risk detection | **Câu 9 > 0** → `riskFlag: true` | PHQ-9 câu 9 = "ý định tự hại". Đây là chỉ báo nhạy cảm nhất trong công cụ. |
| Severity mapping | `0-4:1 / 5-9:2 / 10-14:3 / 15-27:4` | Theo guideline PHQ-9 chính thức. Mapping sang `severityLevel` 1-4 để FE dễ hiển thị. |

**TODO khi thay BE thật**: chỉ cần thay mock `mockSubmitIntake` → `httpClient.post('/matching/intake')`. Schema `{intakeId, severityLevel, tags, riskFlag}` đã chuẩn hóa.

### 2.2 Matching algorithm: Weighted Multi-Factor Scoring

**Phương án được chọn**: công thức tuyến tính có trọng số (weighted sum), mỗi yếu tố chuẩn hóa về `[0, 1]`.

```
score = round(100 * (
    0.40 × specialtyOverlap
  + 0.25 × experienceFit
  + 0.15 × ageCompat
  + 0.10 × genderPref
  + 0.10 × ratingNorm
))
```

#### Tại sao KHÔNG dùng ML/AI ngay từ đầu?

| Phương án | Ưu điểm | Nhược điểm | Kết luận |
|-----------|---------|-----------|----------|
| **Weighted sum** ✓ | Transparent, dễ debug, không cần training data, chạy realtime, weight điều chỉnh được | Không học được pattern phức tạp | **CHỌN** cho MVP/mock |
| ML (collaborative filtering) | Học được từ lịch sử book/review | Cần cold-start dataset, model versioning, latency | Để cho EPIC sau khi có data |
| Content-based (TF-IDF + cosine) | Tốt cho text matching | Specialty là tag rời rạc, không phù hợp | Không phù hợp với domain |
| Rule-based cứng | Dễ hiểu nhất | Không có "AI feel", khó scale | Outdated |

#### 5 yếu tố — chi tiết & lý do chọn trọng số

Xem implementation: `src/features/matching/domain/matchingScoring.js`

| Yếu tố | Trọng số | Cách tính | Lý do chọn trọng số |
|---------|----------|-----------|---------------------|
| **specialtyOverlap** | **40%** | `countOverlap(patient.tags, therapist.specialty) / patient.tags.length` | Quan trọng nhất — therapist phải có chuyên môn khớp với vấn đề của bệnh nhân (vd: trầm cảm → cần therapist có tag `depression`). Đây là yếu tố "cứng" nhất. |
| **experienceFit** | **25%** | Bảng map severity → minExp; cộng điểm thưởng nếu vượt yêu cầu | Severity 4 (nặng) cần therapist ≥5 năm. Không thể giao bệnh nhân nặng cho therapist mới — trách nhiệm lâm sàng. |
| **ageCompat** | **15%** | Bệnh nhân có thuộc `servedAgeGroups` của therapist không? | Nhóm tuổi ảnh hưởng đến ngôn ngữ, vấn đề, cách tiếp cận. Teen cần therapist chuyên teen. |
| **genderPref** | **10%** | Match hoặc `preferredGender === 'any'` → 1, else 0 | Một số bệnh nhân có nhu cầu cụ thể về giới tính (vd: phụ nữ bị bạo lực gia đình muốn nói chuyện với therapist nữ). Trọng số thấp vì không nên là yếu tố chính. |
| **ratingNorm** | **10%** | `clamp((rating - 3.0) / 2.0, 0, 1)` | Rating 3.0 = trung bình, 5.0 = tốt nhất. Trọng số thấp vì rating dễ bị bias (số lượt review ít thì rating noise). |

**Tổng = 100%**, mỗi yếu tố ∈ [0, 1] → score ∈ [0, 100].

#### Threshold cho UI badge

| Score | Badge color | Label |
|-------|-------------|-------|
| ≥80 | Green | Xuất sắc |
| ≥60 | Blue | Tốt |
| ≥40 | Yellow | Khá |
| <40 | Red | Thấp |

> Xem `MatchScoreBadge.jsx` (`getScoreLevel()`) — dễ chỉnh ngưỡng nếu sau này muốn strict hơn.

### 2.3 Mock-first, BE-ready: Repository pattern

**Quyết định kiến trúc** (theo plan dòng 65):

```
matchingRepository = {
  submitIntake:    USE_MOCK ? mockSubmitIntake    : httpClient.post('/matching/intake'),
  getRecommendations: USE_MOCK ? mockGetRecommendations : httpClient.get('/matching/recommendations'),
}
```

| Tiêu chí | Lý do |
|----------|-------|
| **Toggle qua env** `VITE_USE_MOCK` | Dev/test không cần BE. Demo nhanh. Khi BE ready → chỉ cần set `false`. |
| **Default = `true`** | Tránh break app khi dev chưa có BE. |
| **Mock có `setTimeout` random 300-1200ms** | Giả lập network delay để test loading state + spinner. |
| **Seed 4 therapist cố định** | Deterministic cho screenshot, test, demo. Khi BE có → ẩn mock này. |

### 2.4 Frontend architecture: Clean Architecture

Theo pattern `features/session/` đã có sẵn:

```
features/matching/
├── domain/       ← Pure: typedefs, Zod, scoring algorithm, use-case
├── data/         ← Repository (mock/http) + TanStack Query hooks
├── ui/           ← Components + Pages (chỉ compose, không gọi http)
└── index.js      ← Barrel export
```

**Quy tắc enforced** (xem `.eslintrc` + review checklist):
- `domain/` KHÔNG import React, axios, httpClient.
- UI components KHÔNG gọi `httpClient` trực tiếp — phải qua hook trong `data/`.
- Tất cả mutation/query đều có JSDoc + handling `onSuccess` / `onError`.

### 2.5 Multi-step form: 2 bước

| Bước | Component | Validate | Submit |
|------|-----------|----------|--------|
| 1. Demographics | `DemographicsForm.jsx` | Zod `demographicsSchema` | → state + next step |
| 2. PHQ-9 | `Phq9Questionnaire.jsx` | Stepper, disable "Tiếp theo" nếu chưa trả lời | → submit mutation |

**Lý do chọn multi-step thay vì single-page**:
- PHQ-9 có 9 câu hỏi nhạy cảm — tách riêng giúp user tập trung.
- Progress bar (`1/9 → 9/9`) giảm cognitive load.
- Crisis warning cho câu 9 có không gian hiển thị tốt hơn.
- Validate từng bước → không phải cuộn lại fix lỗi ở form dài.

### 2.6 State management giữa 2 trang

Vì recommendations page cần `demographics` + `intakeResult` mà URL chỉ chứa `intakeId`:

**Phương án được chọn**: `sessionStorage` (2 keys: `matching_demographics`, `matching_intake_result`).

| Phương án | Ưu | Nhược | Kết luận |
|-----------|----|-------|----------|
| **sessionStorage** ✓ | Đơn giản, không cần BE thêm, tự động clear khi tab đóng | Mất khi refresh nhiều lần | **CHỌN** cho MVP |
| URL params (encode JSON) | Share-able, refresh-safe | URL dài, đọc/ghi phức tạp | Cân nhắc cho EPIC sau |
| Gọi lại BE lấy intake | Robust, single source of truth | Tốn request, cần endpoint mới | Khi BE có thì làm |

> Khi BE thật sẵn sàng, FE chỉ cần gọi `GET /matching/intake/:id` để lấy lại data → bỏ `sessionStorage`.

---

## 3. Quyết định thiết kế quan trọng

### 3.1 Tại sao KHÔNG dùng stepper UI library có sẵn?

`Phq9Questionnaire` tự build stepper bằng `useState` thay vì dùng `react-hook-form` stepper hoặc library ngoài:

- Chỉ có 9 bước cố định → không cần dynamic form.
- Logic "Tiếp theo" disable khi chưa trả lời → đơn giản hơn RHF wizard.
- Tái sử dụng được pattern shadcn Card + Button → style consistent.
- Tránh thêm dependency.

### 3.2 Tại sao PHQ-9 score do BE tính?

- BE có thể áp dụng thêm **cultural adjustment** (PHQ-9 có thể over-diagnose ở một số nền văn hóa).
- BE có thể kết hợp với **clinical history** của user → severity chính xác hơn.
- FE không nên "chẩn đoán" — chỉ hiển thị + điều hướng.
- **Mock hiện tại FE tính** (do chưa có BE), nhưng đã đặt comment `// TODO: BE thật sẽ trả về`.

### 3.3 Tại sao lưu `riskFlag` ở `intakeResult` thay vì check real-time câu 9?

- `riskFlag` đã được "freeze" tại thời điểm submit → audit trail chính xác.
- Crisis banner hiển thị ở recommendations page (sau khi đã có kết quả chính thức).
- Real-time warning ở câu 9 trong PHQ-9 form vẫn có (`<AlertTriangle>` inline) — nhưng official risk chỉ khi BE xác nhận.

### 3.4 Accessibility considerations

- **Label + control**: tất cả input đều `<Label htmlFor>` đúng (pass `jsx-a11y/label-has-associated-control`).
- **Radio group**: dùng `<input type="radio">` với `<label>` wrap → screen reader đọc được.
- **Color-blind friendly**: badge score dùng cả text label "Xuất sắc/Tốt/Khá/Thấp" + màu sắc → không phụ thuộc màu.
- **Crisis banner**: `<AlertTriangle>` icon + text, không chỉ màu.

### 3.5 Out of scope (theo plan dòng 236-242)

- Nút "Đặt lịch" trong card → chỉ toast placeholder.
- AI Insights, anonymous chat → EPIC 2.
- Lesson library, drag-drop → EPIC 3.
- Feedback loop → EPIC 4.
- Admin dashboard → EPIC 5.

---

## 4. Cấu trúc file

```
src/features/matching/
├── domain/
│   ├── matching.js                       # JSDoc typedefs + constants (PHQ9_QUESTIONS, SEVERITY_LABELS, SEVERITY_TAGS)
│   ├── matchingSchemas.js                # Zod: demographics, phq9, intake, intakeResult, therapistMatch
│   ├── matchingScoring.js                # Pure: scoreTherapist(patient, therapist) → { score, breakdown }
│   └── validateIntakeUseCase.js          # Validate trước khi submit (throw ZodError nếu invalid)
├── data/
│   ├── matchingRepository.js             # Mock data + http switch (VITE_USE_MOCK)
│   └── matchingQueries.js                # useSubmitIntakeMutation, useRecommendationsQuery, useStoredIntakeResult
├── ui/
│   ├── pages/
│   │   ├── MatchingIntakePage.jsx        # 2-step intake flow + step indicator
│   │   └── TherapistRecommendationsPage.jsx  # Hiển thị results + crisis banner
│   └── components/
│       ├── DemographicsForm.jsx          # Step 1: gender / dateOfBirth / symptomDurationMonths
│       ├── Phq9Questionnaire.jsx         # Step 2: 9 câu stepper với progress bar
│       ├── TherapistMatchCard.jsx        # Card 1 therapist + avatar + score + breakdown collapsible
│       └── MatchScoreBadge.jsx           # Badge % (4 mức màu)
└── index.js                              # Barrel export
```

**Files sửa**:
- `src/app/router.jsx` — thêm `/match/intake`, `/match/recommendations` (RoleGuard ROLE_USER).
- `src/pages/user/UserDashboardPage.jsx` — thêm CTA "Bắt đầu ghép cặp".
- `src/features/auth/domain/user.js` — thêm optional `gender`, `dateOfBirth`, `symptomDurationMonths`.
- `.env.example` — thêm `VITE_USE_MOCK=true`.
- `docs/CHANGELOG.md` — entry `[Unreleased]`.

---

## 5. Testing guide

### 5.1 Manual UI test

```bash
git checkout feature/epic-1-ai-matching-onboarding
yarn dev
```

1. Login với user → `/user` → click **"Bắt đầu ghép cặp"**.
2. **Step 1**: chọn gender, nhập DOB, chọn duration → "Tiếp tục".
3. **Step 2**: trả lời 9 câu PHQ-9 (0-3) → "Hoàn thành".
4. Loading overlay → redirect `/match/recommendations?intakeId=...`.
5. Verify:
   - Severity badge hiển thị đúng (sum câu 1-9).
   - Nếu câu 9 > 0 → crisis banner vàng.
   - Tags hiển thị theo `SEVERITY_TAGS[severityLevel]`.
   - 4 therapist cards sort giảm theo score.
   - "Xem chi tiết điểm matching" hiển thị breakdown.
   - Click "Đặt lịch" → toast "đang phát triển".

### 5.2 Test severity mapping

| Câu 1-9 sum | Severity | Badge color | Tags |
|-------------|----------|-------------|------|
| 0-4 | 1 (Tối thiểu) | default | stress, self-care |
| 5-9 | 2 (Nhẹ) | secondary | anxiety, mild-depression |
| 10-14 | 3 (Trung bình) | destructive | depression, anxiety, stress |
| 15-27 | 4 (Nặng) | destructive | depression, crisis, trauma |

### 5.3 Test scoring edge cases

| Scenario | Expected |
|----------|----------|
| Patient 28 tuổi, severity 3, depression | Match với therapist có `depression` + `30-45` group + ≥3 năm exp |
| Patient female, `preferredGender: 'female'` | Ưu tiên therapist nữ |
| Patient `<18`, severity 1 | Therapist `t3` (Lê Bảo Ngọc, teen) match cao nhất |
| All therapist cùng điểm | Sort stable theo thứ tự seed |

---

## 6. Hướng migrate sang BE thật

Khi backend sẵn sàng, checklist migration:

1. **[Backend]** Implement 2 endpoints:
   - `POST /matching/intake` — body: `{ demographics, phq9Answers, preferredGender }` → `{ intakeId, severityLevel, tags, riskFlag }`
   - `GET /matching/recommendations?intakeId=...` → `{ intakeId, matches: [{ therapist, score, breakdown }] }`

2. **[Frontend] Config**:
   - Set `VITE_USE_MOCK=false` trong `.env`.
   - KHÔNG cần sửa code UI — `matchingRepository` tự switch.

3. **[Frontend] Optional — bỏ sessionStorage**:
   - Sau khi có `GET /matching/intake/:id`, recommendations page có thể fetch lại `demographics` từ BE → không cần `sessionStorage`.

4. **[Frontend] Scoring fallback**:
   - Khi BE down/trial, FE vẫn có thể dùng local scoring như fallback.
   - Hoặc: ẩn mock khi BE stable (set `VITE_USE_MOCK=false`).

5. **[Frontend] Weight tuning**:
   - Hiện tại weights hardcoded trong `matchingScoring.js`.
   - Có thể lưu trong env hoặc config BE trả về để A/B test mà không cần deploy.

---

## 7. Risks & Mitigations

| Risk | Mitigation trong code |
|------|------------------------|
| Mock scoring không khớp BE | Document trong JSDoc là mock. TODO comment ở `matchingRepository.js` line 178. |
| User refresh recommendations page → mất sessionStorage | Hiện tại graceful — show error card với "Thử lại" button. Khi BE có, fetch lại từ `/intake/:id`. |
| PHQ-9 câu 9 không trigger crisis banner | `riskFlag` check ở cả intake response + recommendations page. |
| Conflict khi sửa `router.jsx` | Thêm routes theo alphabet (`match/...` sau `login`/`register`, trước `session/...`). Không reorder. |
| `User` typedef thay đổi ảnh hưởng auth | Chỉ thêm optional fields, không sửa field bắt buộc. |
| Therapist data leak trước khi consent | Mock data public (không nhạy cảm). BE thật cần auth + RBAC. |

---

## 8. Acceptance Criteria mapping

### US1.1

| AC | Implementation | File |
|----|----------------|------|
| Hệ thống yêu cầu Giới tính, Độ tuổi, Thời gian triệu chứng | `demographicsSchema` (Zod required) | `matchingSchemas.js:14` |
| Form khảo sát PHQ-9 | `Phq9Questionnaire` (9 câu × 4 mức stepper) | `Phq9Questionnaire.jsx` |

### US1.2

| AC | Implementation | File |
|----|----------------|------|
| Match dựa trên tình trạng/giới tính/tuổi (BN) vs kinh nghiệm/chuyên môn/giới tính/thành tích (Therapist) | `scoreTherapist(patient, therapist)` với 5 weighted factors | `matchingScoring.js:142` |
| Hiển thị % matching score | `MatchScoreBadge` + `TherapistMatchCard` | `MatchScoreBadge.jsx`, `TherapistMatchCard.jsx` |

---

## 9. References

- **PHQ-9**: Spitzer, R. L., Kroenke, K., Williams, J. B., & the Patient Health Questionnaire Primary Care Study Group. (1999). Validation and utility of a self-report version of PRIME-MD. *JAMA*, 282(18), 1737-1744.
- **Severity thresholds**: Kroenke, K., Spitzer, R. L., & Williams, J. B. (2001). The PHQ-9: validity of a brief depression severity measure. *J Gen Intern Med*, 16(9), 606-613.
- **Weighted scoring pattern**: McKinney, W. (2012). *Python for Data Analysis*. O'Reilly. (Ch. 12 — rescoring methods, normalization).
- **Clean Architecture**: Martin, R. C. (2017). *Clean Architecture*. Prentice Hall.

---

> **Tóm lại**: Phương pháp EPIC 1 chọn là **PHQ-9 chuẩn quốc tế + Weighted Multi-Factor Scoring** (5 yếu tố), chạy trên FE trong mock mode và sẵn sàng switch sang BE thật qua env toggle. Đây là đánh đổi hợp lý giữa **transparency** (dễ debug, dễ tune) và **đủ tốt cho MVP** (không cần training data).
