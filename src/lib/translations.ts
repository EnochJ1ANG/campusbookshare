export type Lang = "en" | "zh";

type DictEntry = {
  en: string;
  zh: string;
};

export const STATUS_LABELS: Record<string, DictEntry> = {
  // BookCopy statuses
  PENDING_INSPECTION: { en: "Pending Inspection", zh: "待审核" },
  AVAILABLE: { en: "Available", zh: "可借阅" },
  RESERVED: { en: "Reserved", zh: "已预约" },
  ON_LOAN: { en: "On Loan", zh: "借阅中" },
  OVERDUE: { en: "Overdue", zh: "已逾期" },
  UNDER_REVIEW: { en: "Under Review", zh: "审查中" },
  WITHDRAWN: { en: "Withdrawn", zh: "已下架" },
  // Loan statuses
  EXPIRED: { en: "Expired", zh: "已过期" },
  RETURNED: { en: "Returned", zh: "已归还" },
  ESCALATED: { en: "Escalated", zh: "已升级处理" },
  // Deposit statuses
  REQUIRED: { en: "Deposit Required", zh: "待确认押金" },
  CONFIRMED: { en: "Confirmed (Held)", zh: "已确认 (托管中)" },
  REFUND_PENDING: { en: "Refund Pending", zh: "待退款" },
  REFUNDED: { en: "Refunded", zh: "已退款" },
  DISPUTED_SETTLED: { en: "Disputed Settled", zh: "争议已结算" },
  // Appeal statuses
  PENDING: { en: "Pending", zh: "待审核" },
  APPROVED: { en: "Approved", zh: "已批准" },
  REJECTED: { en: "Rejected", zh: "已拒绝" },
};

export const ROLE_LABELS: Record<string, DictEntry> = {
  ADMIN: { en: "ADMIN", zh: "管理员" },
  STUDENT: { en: "STUDENT", zh: "学生" },
  SYSTEM: { en: "SYSTEM", zh: "系统" },
};

export const CONDITION_GRADE_LABELS: Record<string, DictEntry> = {
  LIKE_NEW: { en: "Like New (75%)", zh: "近乎全新 (75%)" },
  GOOD: { en: "Good (55%)", zh: "良好 (55%)" },
  FAIR: { en: "Fair (35%)", zh: "一般 (35%)" },
};

export const CREDIT_TIER_LABELS: Record<string, DictEntry> = {
  TRUSTED: { en: "Trusted", zh: "高信用" },
  STANDARD: { en: "Standard", zh: "标准" },
  WATCHLIST: { en: "Watchlist", zh: "观察" },
  HIGH_RISK: { en: "High Risk", zh: "高风险" },
};

export const CATEGORY_LABELS: Record<string, DictEntry> = {
  "Computer Science": { en: "Computer Science", zh: "计算机科学" },
  "Software Engineering": { en: "Software Engineering", zh: "软件工程" },
  Systems: { en: "Systems", zh: "计算机系统" },
  Networking: { en: "Networking", zh: "计算机网络" },
  "Artificial Intelligence": { en: "Artificial Intelligence", zh: "人工智能" },
  Mathematics: { en: "Mathematics", zh: "数学" },
  Engineering: { en: "Engineering", zh: "工程学" },
  "Science & Sustainability": { en: "Science & Sustainability", zh: "科学与可持续发展" },
  "Business & Economics": { en: "Business & Economics", zh: "商科与经济学" },
  "General Reading": { en: "General Reading", zh: "通识阅读" },
};

export const USM_SCHOOL_LABELS: Record<string, DictEntry> = {
  "School of Computer Sciences": {
    en: "School of Computer Sciences",
    zh: "计算机科学学院",
  },
  "School of Management": {
    en: "School of Management",
    zh: "管理学院",
  },
  "School of Mathematical Sciences": {
    en: "School of Mathematical Sciences",
    zh: "数学科学学院",
  },
  "School of Electrical & Electronic Engineering": {
    en: "School of Electrical & Electronic Engineering",
    zh: "电气与电子工程学院",
  },
  "School of Humanities": {
    en: "School of Humanities",
    zh: "人文学院",
  },
  "School of Biological Sciences": {
    en: "School of Biological Sciences",
    zh: "生物科学学院",
  },
  "School of Communication": {
    en: "School of Communication",
    zh: "传播学院",
  },
  "School of Educational Studies": {
    en: "School of Educational Studies",
    zh: "教育研究学院",
  },
};

export const GENRE_LABELS: Record<string, DictEntry> = {
  ...CATEGORY_LABELS,
  "AI & Data": { en: "AI & Data", zh: "人工智能与数据" },
  Algorithms: { en: "Algorithms", zh: "算法" },
  Sustainability: { en: "Sustainability", zh: "可持续发展" },
  "Self-Improvement": { en: "Self-Improvement", zh: "自我提升" },
};

export const NOTIFICATION_TYPE_LABELS: Record<string, DictEntry> = {
  REMINDER_3D: { en: "3-Day Reminder", zh: "到期前3天提醒" },
  REMINDER_DUE: { en: "Due Today", zh: "今日到期" },
  OVERDUE_ALERT: { en: "Overdue Alert", zh: "逾期警报" },
  IDLE_NOTICE: { en: "Idle-Stock Notice", zh: "闲置通知" },
  RESTRICTION: { en: "Restriction Notice", zh: "限制通知" },
  SYSTEM: { en: "System Notice", zh: "系统通知" },
};

export const CONSENT_ACTION_LABELS: Record<string, DictEntry> = {
  NONE: { en: "None", zh: "未回复" },
  RENEW_STORAGE: { en: "Renew Storage", zh: "续存 90 天" },
  RETRIEVE: { en: "Retrieve", zh: "申请取回" },
  DONATE: { en: "Donate", zh: "捐赠处理" },
};

export const ENTITY_TYPE_LABELS: Record<string, DictEntry> = {
  User: { en: "User", zh: "用户" },
  Appeal: { en: "Appeal", zh: "申诉" },
  BookCopy: { en: "Book Copy", zh: "图书副本" },
  LoanReservation: { en: "Loan / Reservation", zh: "借阅/预约" },
  Deposit: { en: "Deposit", zh: "模拟押金" },
  Notification: { en: "Notification", zh: "通知" },
  MessageThread: { en: "Message Thread", zh: "站内会话" },
  Report: { en: "Report", zh: "报表" },
  System: { en: "System", zh: "系统" },
};

export const ACTION_TYPE_LABELS: Record<string, DictEntry> = {
  SYSTEM_SEED: { en: "System Seed", zh: "系统初始化种子数据" },
  USER_LOGIN: { en: "User Login", zh: "用户登录" },
  USER_LOGOUT: { en: "User Logout", zh: "用户退出" },
  STUDENT_REGISTERED: { en: "Student Registered", zh: "学生注册" },
  CAMPUS_IDENTITY_VERIFIED: { en: "Campus Identity Verified", zh: "已验证校内身份" },
  PROFILE_PREFERENCES_UPDATED: { en: "Profile Preferences Updated", zh: "更新学术与阅读偏好" },
  USER_NOSHOW_RECORDED: { en: "No-Show Recorded", zh: "记录爽约" },
  USER_NOSHOW_RESET: { en: "No-Show Reset", zh: "重置爽约次数" },
  USER_RESTRICTED_7D: { en: "7-Day Restriction Applied", zh: "应用7天借阅限制" },
  USER_RESTRICTION_CLEARED: { en: "Restriction Cleared", zh: "解除临时限制" },
  USER_RESTRICTED_LIST_UPDATED: { en: "Restricted List Updated", zh: "更新受限名单" },
  CREDIT_SCORE_UPDATED: { en: "Credit Score Updated", zh: "信用分变更" },
  APPEAL_SUBMITTED: { en: "Appeal Submitted", zh: "提交申诉" },
  APPEAL_APPROVED: { en: "Appeal Approved", zh: "批准申诉" },
  APPEAL_REJECTED: { en: "Appeal Rejected", zh: "拒绝申诉" },
  COPY_SUBMITTED: { en: "Copy Submitted", zh: "提交新书" },
  COPY_INTAKE_APPROVED: { en: "Intake Approved", zh: "审核通过入库" },
  COPY_INTAKE_REJECTED: { en: "Intake Rejected", zh: "审核拒绝入库" },
  COPY_SHELF_UPDATED: { en: "Shelf Updated", zh: "更新书架位置" },
  COPY_FLAGGED_IDLE: { en: "Flagged Idle (90d)", zh: "标记90天闲置" },
  COPY_WITHDRAWN: { en: "Copy Withdrawn", zh: "书籍下架" },
  COPY_WITHDRAWN_BY_CONSENT: { en: "Withdrawn (Owner Consent)", zh: "经书主同意下架" },
  OWNER_CONSENT_RENEW_STORAGE: { en: "Owner Renewed Storage", zh: "书主选择续存" },
  OWNER_CONSENT_WITHDRAWAL: { en: "Owner Withdrawal Consent", zh: "书主同意取回/捐赠" },
  RESERVATION_CREATED: { en: "Reservation Created", zh: "创建预约" },
  LOAN_RESERVED: { en: "Book Reserved", zh: "预约书籍" },
  LOAN_RESERVATION_CANCELLED: { en: "Reservation Cancelled", zh: "取消预约" },
  LOAN_COLLECTED: { en: "Loan Collected", zh: "取书确认" },
  LOAN_COLLECTED_ISSUED: { en: "Loan Issued (14d)", zh: "确认押金并发书(14天)" },
  RESERVATION_EXPIRED_NOSHOW: { en: "Expired (No-Show)", zh: "预约过期(计爽约)" },
  LOAN_RETURNED_OK: { en: "Returned OK", zh: "归还验收合格" },
  LOAN_RETURNED_DISPUTED: { en: "Returned (Disputed)", zh: "归还争议标记" },
  LOAN_MARKED_OVERDUE: { en: "Marked Overdue", zh: "标记逾期" },
  LOAN_AUTO_MARKED_OVERDUE: { en: "Auto-Marked Overdue", zh: "自动标记逾期" },
  LOAN_ESCALATED_14D: { en: "Escalated (14d+)", zh: "逾期14天+升级处理" },
  DAMAGE_DISPUTE_FLAGGED: { en: "Damage Dispute Flagged", zh: "标记损坏争议" },
  DEPOSIT_CONFIRMED: { en: "Deposit Confirmed", zh: "确认模拟押金" },
  DEPOSIT_REFUND_QUEUED: { en: "Refund Queued", zh: "押金进入待退款" },
  DEPOSIT_REFUNDED: { en: "Deposit Refunded", zh: "押金已退款" },
  DEPOSIT_DISPUTE_SETTLED: { en: "Dispute Settled", zh: "押金争议已结算" },
  REMINDER_SWEEP_EXECUTED: { en: "Reminder Sweep", zh: "执行到期提醒扫描" },
  ADMIN_REPORT_EXPORTED: { en: "Report Exported", zh: "导出报表" },
  MESSAGE_THREAD_CREATED: { en: "Message Thread Created", zh: "创建站内会话" },
  DEMO_SIMULATE_PICKUP_TIMEOUT: { en: "[DEMO] Pickup Timeout", zh: "[演示] 模拟取书超时" },
  DEMO_SIMULATE_OVERDUE_15D: { en: "[DEMO] Overdue +15d", zh: "[演示] 模拟逾期15天" },
  DEMO_SIMULATE_IDLE_90D: { en: "[DEMO] Idle 90d+", zh: "[演示] 模拟90天闲置" },
};

export const ELIGIBILITY_REASON_LABELS: Record<string, DictEntry> = {
  NOT_STUDENT: {
    en: "Administrator accounts manage inventory and cannot reserve books as borrowers.",
    zh: "管理员账户仅用于管理库存与业务，不能以借阅者身份预约图书。",
  },
  CAMPUS_UNVERIFIED: {
    en: "USM campus email verification is required before reserving books. Complete the 6-digit OTP verification on your Account page.",
    zh: "预约借阅前必须先完成 USM 校内邮箱（@student.usm.my）验证。请前往账户页面输入 6 位模拟 OTP 验证码。",
  },
  SLOTS_FULL: {
    en: "Borrowing limit reached (2 / 2 active slots occupied across reserved, on-loan, and overdue items).",
    zh: "已达借阅上限（预约中、借阅中、已逾期合计已占用 2 / 2 个名额）。",
  },
  OVERDUE_LOAN: {
    en: "You have overdue loan(s). Return overdue books before making new reservations.",
    zh: "您当前有逾期未还图书，请先归还逾期图书后再预约新书。",
  },
  TEMPORARY_RESTRICTION: {
    en: "Borrowing is temporarily restricted. Please check your account page or submit an appeal.",
    zh: "您的借阅权限处于临时限制期，请前往账户页面查看详情或提交申诉。",
  },
  RESTRICTED_LIST: {
    en: "Your account is currently on the restricted borrowing list. You may submit an appeal for admin review.",
    zh: "您的账户目前在内部受限借阅名单中，可提交申诉等待管理员审核。",
  },
  HIGH_RISK_VALUE_LIMIT: {
    en: "High Risk credit tier (score below 60) cannot reserve books with approved replacement value above RM 100.00.",
    zh: "高风险信用等级（信用分低于 60 分）暂不可预约核定赔付价值高于 RM 100.00 的图书。",
  },
};

// Pattern-based mapping for backend API / validation error strings when lang === "zh"
const API_ERROR_PATTERNS_ZH: [RegExp, string][] = [
  [/Unable to clear database to empty state/i, "无法清空数据库至初始空库。"],
  [/Unable to reset database to clean seed state/i, "无法重新导入完整演示数据集。"],
  [/Student email must end with @student\.usm\.my/i, "学生邮箱必须以 @student.usm.my 结尾。"],
  [/Please enter the 6-digit OTP code/i, "请输入 6 位数字验证码。"],
  [/OTP code has expired/i, "验证码已过期，请重新发送模拟 OTP。"],
  [/Invalid 6-digit OTP code/i, "6 位验证码不正确，请核对模拟收件箱中的验证码后重试。"],
  [/campus identity is already verified/i, "您的 USM 校内身份已完成验证。"],
  [/campus email verification is required/i, "请先完成 USM 校内邮箱验证后再预约图书。"],
  [/confirm physical USM Matric Card verification/i, "发书前必须勾选确认已核对借阅人实体 USM 学生证（Matric Card）。"],
  [/Invalid email or password/i, "邮箱或密码错误。"],
  [/Please enter a valid email/i, "请输入有效的邮箱地址。"],
  [/Password is required/i, "请输入密码。"],
  [/Password must be at least 6/i, "密码长度至少需要 6 个字符。"],
  [/email address.*already exists/i, "该邮箱地址已被注册。"],
  [/matric number.*already exists/i, "该学号已被注册。"],
  [/Authentication required/i, "请先登录后再执行此操作。"],
  [/Access denied|privileges required|Student account required/i, "权限不足，无法执行此操作。"],
  [/already have a pending appeal/i, "您已有一条待审核申诉，请勿重复提交。"],
  [/Appeals are only available/i, "仅当账户受限或有爽约记录时才可提交申诉。"],
  [/Please explain your appeal/i, "请至少用 15 个字符说明您的申诉理由。"],
  [/At least 2 unexcused no-shows/i, "需在 60 天内累计至少 2 次无故爽约，方可应用 7 天借阅限制。"],
  [/Please provide a clear reason/i, "请提供至少 5 个字符的明确原因。"],
  [/Approved replacement value cannot exceed the original retail price/i, "核定赔付价值不能超过原零售价。"],
  [/High Risk credit tier.*cannot reserve books/i, "高风险信用等级（低于 60 分）不能预约核定价值超过 RM 100.00 的图书。"],
  [/Original retail price must be at least RM 1\.00/i, "原零售价至少为 RM 1.00。"],
  [/cannot exceed RM 100\.00|Maximum approved value is RM 100\.00/i, "核定赔付价值不能超过原零售价。"],
  [/Minimum value is RM 1\.00/i, "最低估价不能低于 RM 1.00。"],
  [/Length cannot exceed 30/i, "长度不能超过 30 cm。"],
  [/Width cannot exceed 25/i, "宽度不能超过 25 cm。"],
  [/Thickness cannot exceed 8/i, "厚度不能超过 8 cm。"],
  [/Mouldy|moldy|mould|mold/i, "发霉或霉变书籍不符合卫生与存放标准，已被拒绝。"],
  [/water-damaged|water damaged/i, "严重水损书籍不能纳入共享库存。"],
  [/severely damaged/i, "严重破损书籍不符合共享条件。"],
  [/torn pages/i, "存在撕页的书籍暂不接受入库。"],
  [/missing pages/i, "缺页书籍不完整，无法共享。"],
  [/rare edition|Rare editions|signed|collectible/i, "珍稀/签名/收藏版书籍不符合普通纸质书共享政策。"],
  [/non-book|Non-book|magazine|newspaper|loose sheets|photocopy/i, "仅接受普通装订纸质书（不接受非书籍、杂志、报纸、散页或复印件）。"],
  [/Confirm this is an ordinary printed book/i, "请确认这是普通装订纸质书。"],
  [/Confirm this book is not a rare/i, "请确认此书不是珍稀、签名或收藏版。"],
  [/Confirm this book is clean/i, "请确认书籍整洁无发霉、水渍或缺页。"],
  [/Copy ID must follow the format/i, "副本编号格式须为 CBS-YYYY-XXXX（例如 CBS-2026-0013）。"],
  [/Copy ID .* is already assigned/i, "该副本编号已被其他图书占用。"],
  [/Shelf location is required|Shelf location must be at least/i, "请填写有效的书架位置（至少 3 个字符）。"],
  [/rejection reason/i, "请填写明确的拒绝原因（至少 5 个字符）。"],
  [/Automatic disposal is strictly prohibited/i, "严禁自动处置或下架。仅在书主明确记录“申请取回”或“捐赠处理”同意后才可下架。"],
  [/minimum 90 days required/i, "该副本闲置时间尚未达到 90 天审核门槛。"],
  [/cannot reserve a book that you own/i, "您不能预约自己提交并拥有的图书。"],
  [/Only AVAILABLE books can be reserved/i, "仅“可借阅”状态的图书可以被预约。"],
  [/just reserved by another student/i, "该图书刚刚被其他同学预约，请刷新页面。"],
  [/Borrowing limit reached/i, "已达借阅上限（最多同时占用 2 个名额）。"],
  [/overdue loan/i, "您当前有逾期图书，须先归还后再预约新书。"],
  [/temporarily restricted/i, "您的借阅权限处于临时限制期。"],
  [/restricted borrowing list/i, "您的账户目前在受限借阅名单中。"],
  [/Copy ID mismatch/i, "副本编号核验不一致，请重新核对。"],
  [/matric number mismatch/i, "学生学号核验不一致，请重新核对。"],
  [/Return condition notes are required/i, "请填写归还书况备注（至少 3 个字符）。"],
  [/settlement notes/i, "请输入争议结算说明（至少 5 个字符）。"],
  [/Unsupported image format/i, "不支持的图片格式，请上传 JPEG、PNG 或 WebP 图片。"],
  [/Image size must be between/i, "图片大小须在 1 字节至 5 MB 之间。"],
  [/Message cannot be empty/i, "消息内容不能为空。"],
  [/not a participant/i, "无权访问：您不是该会话的参与方。"],
  [/only message Admin regarding your own loan/i, "无权操作：只能就您本人的借阅联系管理员。"],
  [/Only RESERVED loans can simulate pickup timeout/i, "仅“已预约”状态的记录可模拟取书超时。"],
  [/Only ON_LOAN records can simulate overdue/i, "仅“借阅中”状态的记录可模拟逾期 15 天。"],
  [/Only AVAILABLE copies can simulate 90-day idle/i, "仅“可借阅”状态的副本可模拟 90 天闲置。"],
  [/Network error/i, "网络错误，请稍后重试。"],
];

export const TRANSLATIONS = {
  // Brand & Global Navigation
  "app.subtitle": { en: "Printed-Book Sharing & Borrowing System", zh: "校园纸质书共享与借阅系统" },
  "app.footer": {
    en: "CampusBookShare · USM CAT304 Group Project · All deposits are strictly simulated (no live payment gateway).",
    zh: "CampusBookShare · USM CAT304 小组项目 · 所有押金均为模拟记录（无真实支付网关）。",
  },
  "nav.explore": { en: "Explore", zh: "浏览" },
  "nav.student": { en: "Student", zh: "学生功能" },
  "nav.administration": { en: "Administration", zh: "管理员功能" },
  "nav.overview": { en: "Overview", zh: "总览" },
  "nav.catalogue": { en: "Book Catalogue", zh: "图书目录" },
  "nav.loans": { en: "Loans & Deposits", zh: "借阅与押金" },
  "nav.account": { en: "Account & Appeals", zh: "账户与申诉" },
  "nav.myLoans": { en: "My Loans", zh: "我的借阅" },
  "nav.submitBook": { en: "Submit a Book", zh: "提交共享书籍" },
  "nav.myBooks": { en: "My Books", zh: "我的书籍" },
  "nav.messages": { en: "Messages", zh: "站内消息" },
  "nav.notifications": { en: "Notifications", zh: "通知中心" },
  "nav.adminOverview": { en: "Admin Overview", zh: "管理总览" },
  "nav.circulationDesk": { en: "Circulation Desk", zh: "借还服务台" },
  "nav.deposits": { en: "Simulated Deposits", zh: "模拟押金" },
  "nav.inventory": { en: "Intake & Inventory", zh: "入库与库存" },
  "nav.idleStock": { en: "90-Day Idle Stock", zh: "90天闲置审核" },
  "nav.usersAppeals": { en: "Users & Appeals", zh: "用户与申诉" },
  "nav.auditTrail": { en: "Audit Trail", zh: "审计日志" },
  "nav.demoTools": { en: "Demo Tools", zh: "演示工具" },
  "nav.signIn": { en: "Sign In", zh: "登录" },
  "nav.signOut": { en: "Sign Out", zh: "退出登录" },
  "nav.signingOut": { en: "Signing out...", zh: "正在退出..." },
  "nav.register": { en: "Register", zh: "注册" },
  "nav.memberAccess": { en: "Member Access", zh: "会员入口" },
  "nav.memberAccessDesc": {
    en: "Sign in to view your borrowing eligibility, submit books, or manage campus inventory.",
    zh: "登录后可查看借阅资格、提交共享书籍、站内咨询或管理校园库存。",
  },
  "nav.sdgTitle": { en: "UN SDG 12 · Target 12.5", zh: "联合国 SDG 12 · 目标 12.5" },
  "nav.sdgDesc": {
    en: "Extending printed-book lifecycles across student cohorts to reduce campus paper waste.",
    zh: "延长纸质教材在学生群体间的流转周期，减少校园纸张浪费。",
  },
  "nav.openMenu": { en: "Open navigation", zh: "打开导航菜单" },
  "nav.closeMenu": { en: "Close navigation", zh: "关闭导航菜单" },
  "nav.messagesAria": { en: "Messages ({n} unread)", zh: "站内消息（{n} 条未读）" },
  "nav.notificationsAria": { en: "Notifications ({n} unread)", zh: "通知中心（{n} 条未读）" },

  // Common
  "common.search": { en: "Search", zh: "搜索" },
  "common.filter": { en: "Filter", zh: "筛选" },
  "common.clearFilters": { en: "Clear filters", zh: "清除筛选" },
  "common.cancel": { en: "Cancel", zh: "取消" },
  "common.save": { en: "Save", zh: "保存" },
  "common.all": { en: "All", zh: "全部" },
  "common.unread": { en: "Unread", zh: "未读" },
  "common.loading": { en: "Loading...", zh: "加载中..." },
  "common.allStatuses": { en: "All Statuses", zh: "全部状态" },
  "common.allCategories": { en: "All Categories", zh: "全部分类" },
  "common.allActions": { en: "All Action Types", zh: "全部操作类型" },
  "common.allEntities": { en: "All Entities", zh: "全部实体类型" },
  "common.roleFilter": { en: "Role", zh: "角色" },
  "common.unassigned": { en: "Unassigned", zh: "未分配" },
  "common.yes": { en: "Yes", zh: "是" },
  "common.no": { en: "No", zh: "否" },
  "common.none": { en: "None", zh: "无" },
  "common.never": { en: "Never", zh: "从未" },
  "common.completed": { en: "Completed", zh: "已完成" },
  "common.days": { en: "{n} days", zh: "{n} 天" },
  "common.daysAgo": { en: "{n} days ago", zh: "{n} 天前" },
  "common.daysIdle": { en: "{n} days idle", zh: "已闲置 {n} 天" },
  "common.daysOverdue": { en: "{n} days overdue", zh: "逾期 {n} 天" },
  "common.daysLate": { en: "{n}d late", zh: "逾期 {n} 天" },
  "common.actor": { en: "Actor", zh: "操作者" },
  "common.role": { en: "Role", zh: "角色" },
  "common.status": { en: "Status", zh: "状态" },
  "common.notes": { en: "Notes", zh: "备注" },
  "common.timestamp": { en: "Timestamp", zh: "时间戳" },
  "common.summary": { en: "Summary", zh: "摘要" },
  "common.actions": { en: "Actions", zh: "操作" },
  "common.entity": { en: "Entity", zh: "实体" },
  "common.actionType": { en: "Action Type", zh: "操作类型" },
  "common.owner": { en: "Owner", zh: "书主" },
  "common.borrower": { en: "Borrower", zh: "借阅者" },
  "common.matric": { en: "Matric", zh: "学号" },
  "common.deposit": { en: "Deposit", zh: "押金" },
  "common.amount": { en: "Amount", zh: "金额" },
  "common.value": { en: "Value", zh: "金额" },
  "common.category": { en: "Category", zh: "分类" },
  "common.shelf": { en: "Shelf", zh: "书架" },
  "common.copyId": { en: "Copy ID", zh: "副本编号" },
  "common.refId": { en: "Reference ID", zh: "参考编号" },
  "common.bookCopy": { en: "Book Copy", zh: "图书副本" },
  "common.due": { en: "Due", zh: "应还日期" },
  "common.returned": { en: "Returned", zh: "归还日期" },
  "common.reserved": { en: "Reserved", zh: "预约日期" },
  "common.collected": { en: "Collected", zh: "取书日期" },
  "common.pickupBy": { en: "Pickup by", zh: "取书截止" },
  "common.pickupDeadline": { en: "Pickup Deadline", zh: "取书截止" },
  "common.dueReturned": { en: "Due / Returned", zh: "应还 / 归还" },
  "common.simulatedDeposit": { en: "Simulated Deposit", zh: "模拟押金" },
  "common.depositStatus": { en: "Deposit Status", zh: "押金状态" },
  "common.loanStatus": { en: "Loan Status", zh: "借阅状态" },
  "common.dimensionsShort": { en: "Dimensions (cm)", zh: "尺寸 (cm)" },
  "common.qrScanLabel": { en: "Scan at Collection Point", zh: "收集点扫码核验" },
  "common.copies": { en: "Copies", zh: "副本" },
  "common.role.ADMIN": { en: "ADMIN", zh: "管理员" },
  "common.role.STUDENT": { en: "STUDENT", zh: "学生" },

  // Auth Pages
  "auth.loginTitle": { en: "Sign in to CampusBookShare", zh: "登录 CampusBookShare" },
  "auth.loginSubtitle": {
    en: "USM CAT304 · Sustainable Printed-Book Sharing",
    zh: "USM CAT304 · 可持续校园纸质书共享平台",
  },
  "auth.email": { en: "University Email", zh: "大学邮箱" },
  "auth.emailPlaceholder": { en: "name@student.usm.my", zh: "name@student.usm.my" },
  "auth.password": { en: "Password", zh: "密码" },
  "auth.passwordMinPlaceholder": { en: "Min. 6 characters", zh: "至少 6 个字符" },
  "auth.confirmPassword": { en: "Confirm Password", zh: "确认密码" },
  "auth.confirmPasswordPlaceholder": { en: "Repeat password", zh: "再次输入密码" },
  "auth.fullName": { en: "Full Name", zh: "姓名" },
  "auth.fullNamePlaceholder": { en: "e.g. Nur Farah binti Ismail", zh: "例如：陈小明 / Nur Farah" },
  "auth.matricNo": { en: "Matric Number", zh: "学号 (Matric No)" },
  "auth.matricPlaceholder": { en: "e.g. 162345", zh: "例如：162345" },
  "auth.signInBtn": { en: "Sign In", zh: "登录" },
  "auth.signingIn": { en: "Signing in...", zh: "正在登录..." },
  "auth.newStudent": { en: "New USM student?", zh: "尚未注册？" },
  "auth.createAccountLink": { en: "Create a student account", zh: "创建学生账户" },
  "auth.quickLogin": {
    en: "Demo Quick-Login (Presentation Helper)",
    zh: "演示快捷登录（汇报专用）",
  },
  "auth.demoAdminLabel": { en: "Dr. Nurul Huda (Admin)", zh: "Dr. Nurul Huda（管理员）" },
  "auth.demoAdminNote": {
    en: "Full intake, appeals & idle-stock access",
    zh: "拥有审核入库、申诉、闲置与演示工具权限",
  },
  "auth.demoS1Label": { en: "Aiman Hakim (Student 1)", zh: "Aiman Hakim（学生 1）" },
  "auth.demoS1Note": {
    en: "Trusted (130, 40% off) · 1/2 slots used",
    zh: "高信用 (130分, 6折押金) · 已占 1/2 名额",
  },
  "auth.demoS2Label": { en: "Lim Wei Jie (Student 2)", zh: "Lim Wei Jie（学生 2）" },
  "auth.demoS2Note": {
    en: "Standard (100, 20% off) · owns 95-day idle book",
    zh: "标准 (100分, 8折押金) · 拥有 95 天闲置书籍",
  },
  "auth.demoS3Label": { en: "Priya Nair (Student 3)", zh: "Priya Nair（学生 3）" },
  "auth.demoS3Note": {
    en: "High Risk (55, 0% off) · overdue loan · pending appeal",
    zh: "高风险 (55分, 全额押金) · 逾期受限 · 待审申诉",
  },
  "auth.registerTitle": { en: "Student Registration", zh: "学生账户注册" },
  "auth.registerSubtitle": {
    en: "Join CampusBookShare to borrow and share printed textbooks across USM.",
    zh: "加入 CampusBookShare，在 USM 校园内共享与借阅纸质教材。",
  },
  "auth.createAccountBtn": { en: "Create Student Account", zh: "注册学生账户" },
  "auth.creatingAccount": { en: "Creating account...", zh: "正在创建..." },
  "auth.haveAccount": { en: "Already have an account?", zh: "已有账户？" },
  "auth.passwordMismatch": { en: "Passwords do not match.", zh: "两次输入的密码不一致。" },

  // Home Page
  "home.heroBadge": {
    en: "USM CAT304 · Aligned with UN SDG 12 Target 12.5",
    zh: "USM CAT304 · 对标联合国 SDG 12 目标 12.5",
  },
  "home.heroTitle": { en: "CampusBookShare Overview", zh: "CampusBookShare 平台总览" },
  "home.heroDesc": {
    en: "Circular printed-book sharing for Universiti Sains Malaysia. Track physical inspection, retail-price-capped condition valuation, shelf limits (max 30×25×8 cm), 14-day loans, 90-day idle-stock reviews, and credit-tiered simulated MYR deposits.",
    zh: "理科大学校园纸质书循环共享平台。支持实体检查、基于原零售价与成色的估值折旧、书架尺寸限制（最大 30×25×8 cm）、14天借阅、90天闲置审核及信用分级模拟押金折扣。",
  },
  "home.browseBtn": { en: "Browse Catalogue", zh: "浏览图书目录" },
  "home.signInBtn": { en: "Member Sign In", zh: "会员登录" },
  "home.submitBookBtn": { en: "Submit a Book", zh: "提交共享书籍" },
  "home.adminDashBtn": { en: "Admin Dashboard", zh: "管理员仪表板" },
  "home.quickSearchPlaceholder": {
    en: "Quick search by title, author, ISBN, or Copy ID...",
    zh: "快速搜索书名、作者、ISBN 或副本编号...",
  },
  "home.kpiTotal": { en: "Total Copies", zh: "总副本数" },
  "home.kpiTotalSub": { en: "Covering all 7 lifecycle statuses", zh: "涵盖全部 7 种流转状态" },
  "home.kpiAvailable": { en: "Available Now", zh: "当前可借" },
  "home.kpiAvailableSub": {
    en: "{n} flagged for 90-day idle review",
    zh: "其中 {n} 本已达 90 天闲置标准",
  },
  "home.kpiPending": { en: "Pending Inspection", zh: "待审核入库" },
  "home.kpiPendingSub": {
    en: "Awaiting shelf & condition approval",
    zh: "等待书况检查与分配书架",
  },
  "home.kpiOverdue": { en: "Overdue / Disputes", zh: "逾期 / 争议" },
  "home.kpiOverdueSub": {
    en: "{a} open appeal · {n} unread alerts",
    zh: "{a} 条待审申诉 · {n} 条未读提醒",
  },
  "home.alertOverdueTitle": { en: "Overdue Escalation Ready", zh: "逾期可升级处理" },
  "home.alertOverdueNone": { en: "No overdue copies.", zh: "当前无逾期图书。" },
  "home.alertOverdueDesc": {
    en: "{id} is {d} days past due.",
    zh: "{id} 已逾期 {d} 天。",
  },
  "home.alertIdleTitle": { en: "90-Day Idle-Stock Candidate", zh: "90 天闲置待审图书" },
  "home.alertIdleNone": { en: "No idle-stock candidates.", zh: "当前无 90 天闲置书籍。" },
  "home.alertIdleDesc": {
    en: "{id} idle for {d} days.",
    zh: "{id} 已闲置 {d} 天。",
  },
  "home.alertInspectTitle": { en: "Inspection Queue", zh: "待审入库队列" },
  "home.alertInspectDesc": {
    en: "{n} submission(s) waiting for rack assignment.",
    zh: "{n} 本新提交图书等待核验与分配书架。",
  },
  "home.alertDisputeTitle": { en: "Damage Dispute Review", zh: "损坏争议审查" },
  "home.alertDisputeNone": { en: "No active damage disputes.", zh: "当前无活跃损坏争议。" },
  "home.alertDisputeDesc": {
    en: "{id} refund paused under review.",
    zh: "{id} 押金退款已暂停等待审查。",
  },
  "home.catalogTitle": { en: "Campus Book Catalog", zh: "校园图书目录" },
  "home.catalogSub": {
    en: "All values stored in whole Malaysian sen and displayed as RM XX.XX (capped at original retail price).",
    zh: "所有金额以整数仙存储并统一显示为 RM XX.XX（不超过原零售价）。",
  },
  "home.searchCatLink": { en: "Search Catalogue →", zh: "搜索图书目录 →" },
  "home.colCopyBook": { en: "Copy ID / Book", zh: "副本编号 / 书名" },
  "home.simulatedDeposits": { en: "Simulated Deposits", zh: "模拟押金记录" },
  "home.simulatedDepositsSub": {
    en: "Strictly simulated references — no live payment gateway",
    zh: "仅模拟参考编号 — 无真实支付网关",
  },
  "home.allLoansLink": { en: "All Loans →", zh: "全部借阅 →" },
  "home.recentAudit": { en: "Recent Audit Trail", zh: "最新审计记录" },
  "home.recentAuditSub": {
    en: "Recorded via shared auditLog() mutation helper",
    zh: "所有变更均通过 auditLog() 记录",
  },
  "home.fullLogLink": { en: "Full Log →", zh: "完整日志 →" },

  // Loans Public Overview (/loans)
  "loans.title": { en: "Loans & Simulated Deposits", zh: "借阅与模拟押金总览" },
  "loans.subtitle": {
    en: "Pickup deadline: 2 operating days (skips weekends) · Loan period: 14 calendar days (no renewals in v1).",
    zh: "取书期限：2 个工作日（跳过周末）· 借期：14 个自然日（v1 暂不支持续借）。",
  },
  "loans.heldTotal": { en: "Simulated Deposits Held", zh: "托管中模拟押金总额" },
  "loans.returnNote": { en: "Return note", zh: "归还备注" },
  "loans.damageFlag": { en: "Damage Dispute Flagged", zh: "已标记损坏争议" },

  // Catalogue & Book Detail
  "cat.title": { en: "Book Catalogue", zh: "图书目录" },
  "cat.subtitle": {
    en: "Showing {n} copy/copies · Valuation capped at original retail price · Max 30×25×8 cm",
    zh: "共显示 {n} 本副本 · 估值不超过原零售价 · 最大尺寸 30×25×8 cm",
  },
  "cat.searchPlaceholder": {
    en: "Search by title, author, ISBN, or Copy ID...",
    zh: "搜索书名、作者、ISBN 或副本编号...",
  },
  "cat.submitBtn": { en: "Submit a Book", zh: "提交共享书籍" },
  "cat.details": { en: "Details", zh: "查看详情" },
  "cat.backToCatalogue": { en: "Back to Book Catalogue", zh: "返回图书目录" },
  "cat.noMatches": { en: "No matching books found", zh: "未找到匹配的图书" },
  "cat.noMatchesSub": {
    en: "Try adjusting your title, author, ISBN, category, or status filters.",
    zh: "请尝试调整书名、作者、ISBN、分类或状态筛选条件。",
  },
  "cat.resetFilters": { en: "Reset Filters", zh: "重置筛选" },
  "cat.depositValue": { en: "Approved Replacement Value", zh: "核定赔付价值" },
  "cat.depositSub": {
    en: "Capped at original retail price (depreciated by physical condition grade)",
    zh: "不超过原零售价（按实体书况等级折旧核定）",
  },
  "cat.shelfLocation": { en: "Shelf Location", zh: "书架位置" },
  "cat.pickupHint": {
    en: "Pickup window: 2 operating days (skips weekends)",
    zh: "取书期限：2 个工作日（跳过周末）",
  },
  "cat.dimensions": { en: "Physical Dimensions (L × W × T)", zh: "物理尺寸（长 × 宽 × 厚）" },
  "cat.notProvided": { en: "Not provided", zh: "未提供" },
  "cat.owner": { en: "Book Owner", zh: "书籍所有者" },
  "cat.lastLoaned": { en: "Last Loaned", zh: "上次借出" },
  "cat.neverLoaned": { en: "Never loaned", zh: "从未借出" },
  "cat.noLoansYet": { en: "No loans yet", zh: "暂无借阅" },
  "cat.conditionNotes": { en: "Condition Notes", zh: "书况备注" },
  "cat.idleBadge": { en: "Idle {d}d", zh: "闲置 {d} 天" },
  "cat.idleCandidateBadge": {
    en: "90-Day Idle Candidate ({d}d)",
    zh: "90 天闲置候选 ({d}天)",
  },
  "cat.askOwner": { en: "Ask Book Owner", zh: "咨询书主" },
  "cat.openingChat": { en: "Opening chat...", zh: "正在打开对话..." },

  // Reserve Book Card
  "res.title": { en: "Reserve & Borrowing Eligibility", zh: "预约与借阅资格" },
  "res.slots": { en: "Slots", zh: "借阅名额" },
  "res.signInPrompt": {
    en: "Sign in with a student account to check eligibility and reserve this book (deposit: {amount}, simulated).",
    zh: "使用学生账户登录后即可检测借阅资格并预约此书（模拟押金：{amount}）。",
  },
  "res.signInToReserve": { en: "Sign In to Reserve", zh: "登录后预约" },
  "res.adminNotice": {
    en: "Administrator accounts manage reservations at the Circulation Desk and cannot reserve books as borrowers.",
    zh: "管理员账户仅在借还服务台处理业务，不能以借阅者身份预约图书。",
  },
  "res.openCirculation": { en: "Open Circulation Desk", zh: "打开借还服务台" },
  "res.ownerNotice": {
    en: "You are the registered owner of this book. Manage storage or withdrawal consent on",
    zh: "您是此书的所有者，可前往管理续存或下架同意：",
  },
  "res.unavailableNotice": {
    en: "This copy is currently {status} and cannot be reserved right now.",
    zh: "此副本当前状态为“{status}”，暂不可预约。",
  },
  "res.reserveBtn": { en: "Reserve This Book", zh: "预约此书" },
  "res.reserving": { en: "Reserving...", zh: "正在预约..." },
  "res.eligibleTitle": { en: "Eligible to reserve", zh: "符合借阅预约资格" },
  "res.blockedTitle": { en: "Cannot reserve right now", zh: "当前无法预约" },
  "res.reviewAppealLink": {
    en: "Review Account & Submit Appeal →",
    zh: "查看账户并提交申诉 →",
  },
  "res.confirmedTitle": { en: "Reservation Confirmed", zh: "预约成功" },
  "res.confirmedPickup": {
    en: "Pick up at {shelf} by {date} (2 operating days, skipping weekends).",
    zh: "请于 {date} 前前往 {shelf} 取书（2 个工作日，跳过周末）。",
  },
  "res.confirmedDeposit": {
    en: "Simulated Deposit Ref: {ref} · Amount: {amount} (Status: REQUIRED)",
    zh: "模拟押金参考号：{ref} · 金额：{amount}（状态：待确认押金）",
  },
  "res.confirmedNoRenew": {
    en: "14-day loan period begins on collection · No renewals in v1.",
    zh: "14 天借期自取书时起算 · v1 暂不支持续借。",
  },
  "res.viewMyLoans": { en: "View in My Reservations & Loans →", zh: "前往我的预约与借阅 →" },
  "res.rulePickup": {
    en: "Pickup deadline: 2 operating days (skips Saturday & Sunday)",
    zh: "取书期限：2 个工作日（跳过周六与周日）",
  },
  "res.ruleDeposit": {
    en: "Simulated deposit: {amount} (created as REQUIRED, confirmed at pickup)",
    zh: "模拟押金：{amount}（预约时生成待确认状态，取书时确认）",
  },
  "res.ruleNoRenew": {
    en: "Loan period: 14 calendar days from collection · No renewals in v1",
    zh: "借期：自取书起 14 个自然日 · v1 暂不支持续借",
  },

  // Submit Book
  "sub.title": { en: "Submit a Book for Sharing", zh: "提交纸质书共享" },
  "sub.subtitle": {
    en: "Share ordinary printed university books (value ≤ original retail price, max 30×25×8 cm). New submissions enter as PENDING_INSPECTION.",
    zh: "提交普通纸质教材或读物（核定价值 ≤ 原零售价，最大尺寸 30×25×8 cm）。提交后初始状态为“待审核”。",
  },
  "sub.bookTitle": { en: "Book Title *", zh: "书名 *" },
  "sub.titlePlaceholder": {
    en: "e.g. Data Structures and Algorithm Analysis",
    zh: "例如：数据结构与算法分析",
  },
  "sub.author": { en: "Author(s) *", zh: "作者 *" },
  "sub.authorPlaceholder": { en: "e.g. Mark Allen Weiss", zh: "例如：Mark Allen Weiss" },
  "sub.isbn": { en: "ISBN (optional)", zh: "ISBN（选填）" },
  "sub.category": { en: "Category *", zh: "分类 *" },
  "sub.valueRM": {
    en: "Estimated Replacement Value (RM, ≤ Retail Price) *",
    zh: "预估赔付价值（RM，≤ 原零售价）*",
  },
  "sub.valuePreview": {
    en: "Stored as integer sen · Preview:",
    zh: "以整数仙存储 · 预览：",
  },
  "sub.dimensionsTitle": {
    en: "Physical Dimensions (Collection-Point Shelf Limit: max 30 × 25 × 8 cm)",
    zh: "物理尺寸（回收站书架上限：30 × 25 × 8 cm）",
  },
  "sub.lenLabel": { en: "Length (cm, ≤ 30) *", zh: "长度 (cm, ≤ 30) *" },
  "sub.widLabel": { en: "Width (cm, ≤ 25) *", zh: "宽度 (cm, ≤ 25) *" },
  "sub.thkLabel": { en: "Thickness (cm, ≤ 8) *", zh: "厚度 (cm, ≤ 8) *" },
  "sub.description": { en: "Description *", zh: "书籍简介 *" },
  "sub.descPlaceholder": {
    en: "Briefly describe the edition, course relevance, or topic...",
    zh: "简要说明版本、对应课程或内容主题...",
  },
  "sub.conditionNotes": { en: "Physical Condition Notes *", zh: "书况说明 *" },
  "sub.condPlaceholder": {
    en: "e.g. Clean pages, spine intact, minimal pencil notes in Chapter 2.",
    zh: "例如：页面整洁、书脊完好，第2章有少量铅笔笔记。",
  },
  "sub.photoTitle": {
    en: "Condition Photo (auto-compressed)",
    zh: "书况照片（自动压缩存储）",
  },
  "sub.uploadPhoto": { en: "Upload JPEG / PNG / WebP", zh: "上传 JPEG / PNG / WebP 图片" },
  "sub.uploading": { en: "Uploading...", zh: "正在上传..." },
  "sub.checklistTitle": { en: "Mandatory Eligibility Confirmations", zh: "必须勾选的合规确认" },
  "sub.checkOrdinary": {
    en: "Ordinary bound printed book (not a magazine, photocopy, loose sheets, or non-book item).",
    zh: "普通装订纸质书（非杂志、复印件、散页或非书籍物品）。",
  },
  "sub.checkNotRare": {
    en: "Not a rare, signed, or collectible edition (replacement value ≤ original retail price).",
    zh: "非珍稀、签名或收藏版书籍（核定价值 ≤ 原零售价）。",
  },
  "sub.checkClean": {
    en: "Clean condition: free from mould, water damage, torn or missing pages.",
    zh: "书况整洁：无发霉、水渍、撕页或缺页。",
  },
  "sub.submitBtn": { en: "Submit for Inspection", zh: "提交等待审核" },
  "sub.submitting": { en: "Submitting...", zh: "正在提交..." },
  "sub.successTitle": { en: "Book Submitted for Inspection", zh: "图书已提交等待审核" },
  "sub.successMsg": {
    en: 'Submitted "{title}" as PENDING_INSPECTION ({id}). An admin will inspect it and assign a shelf location.',
    zh: "已提交《{title}》，状态为“待审核”（临时编号 {id}）。管理员检查后将分配书架位置。",
  },
  "sub.blockedHeader": {
    en: "Submission blocked — please fix the following:",
    zh: "提交未通过校验 — 请修正以下问题：",
  },
  "sub.errMinVal": {
    en: "Estimated replacement value must be at least RM 1.00.",
    zh: "预估押金价值至少为 RM 1.00。",
  },
  "sub.errMaxVal": {
    en: "Approved replacement value cannot exceed the original retail price.",
    zh: "核定赔付价值不能超过原零售价。",
  },
  "sub.errLen": { en: "Length must be between 0.1 and 30 cm.", zh: "长度必须在 0.1 到 30 cm 之间。" },
  "sub.errWid": { en: "Width must be between 0.1 and 25 cm.", zh: "宽度必须在 0.1 到 25 cm 之间。" },
  "sub.errThk": { en: "Thickness must be between 0.1 and 8 cm.", zh: "厚度必须在 0.1 到 8 cm 之间。" },
  "sub.errCheckOrdinary": {
    en: "Confirm this is an ordinary printed book.",
    zh: "请确认这是普通纸质书籍。",
  },
  "sub.errCheckNotRare": {
    en: "Confirm this book is not a rare, signed, or collectible edition.",
    zh: "请确认这不是珍稀、签名或收藏版书籍。",
  },
  "sub.errCheckClean": {
    en: "Confirm the book is clean and free from mould or severe damage.",
    zh: "请确认书籍整洁无发霉或严重损坏。",
  },

  // Account & Appeals
  "acc.adminOnlyNotice": {
    en: "That page is restricted to administrators. You have been redirected to your student account.",
    zh: "该页面仅限管理员访问，已为您跳转回学生账户页面。",
  },
  "acc.eligibility": { en: "Borrowing Eligibility", zh: "借阅资格" },
  "acc.eligible": { en: "Eligible to Reserve", zh: "可以预约借阅" },
  "acc.blocked": { en: "Temporarily Blocked", zh: "暂时受限" },
  "acc.slotsAvailable": {
    en: "You have {n} reservation slot(s) available.",
    zh: "您当前还剩 {n} 个可用预约名额。",
  },
  "acc.blockingRulesCount": {
    en: "{n} active blocking rule(s).",
    zh: "当前存在 {n} 项限制规则。",
  },
  "acc.occupiedSlots": { en: "Occupied Slots", zh: "已占用名额" },
  "acc.occupiedSlotsSub": {
    en: "Counts RESERVED, ON_LOAN, and OVERDUE loans",
    zh: "统计已预约、借阅中与已逾期记录",
  },
  "acc.noShows": { en: "No-Shows (Past 60 Days)", zh: "近 60 天爽约次数" },
  "acc.noShowsSub": {
    en: "2 unexcused no-shows may trigger a 7-day restriction",
    zh: "60 天内 2 次无故爽约可触发 7 天借阅限制",
  },
  "acc.whyBlocked": {
    en: "Why You Currently Cannot Reserve Books",
    zh: "当前无法预约借阅的原因",
  },
  "acc.activeLoanSlots": { en: "Active Loan Slots", zh: "当前占用名额的借阅" },
  "acc.noActiveLoans": {
    en: "No active reservations or loans right now.",
    zh: "当前没有进行中的预约或借阅。",
  },
  "acc.submitAppeal": { en: "Submit Restriction / No-Show Appeal", zh: "提交限制 / 爽约申诉" },
  "acc.appealSub": {
    en: "Appeals are reviewed by collection-point administrators and logged in the audit trail.",
    zh: "申诉由管理员审核处理并记录在审计日志中。",
  },
  "acc.appealLabel": { en: "Appeal Explanation", zh: "申诉说明" },
  "acc.appealPlaceholder": {
    en: "Explain why the restriction or unexcused no-show mark should be reviewed (e.g. medical certificate, emergency, clinic visit)...",
    zh: "请说明申诉理由（例如：校医院就诊证明、突发状况等）...",
  },
  "acc.appealCharCount": {
    en: "{n} / 1000 characters (min. 15)",
    zh: "{n} / 1000 字符（至少 15 字符）",
  },
  "acc.appealBtn": { en: "Submit Appeal", zh: "提交申诉" },
  "acc.appealSubmitting": { en: "Submitting...", zh: "提交中..." },
  "acc.appealSubmitted": {
    en: "Appeal submitted successfully. An administrator will review it shortly.",
    zh: "申诉已提交成功，管理员将尽快审核。",
  },
  "acc.appealPending": {
    en: "You currently have a pending appeal awaiting administrator review. You will be notified once a decision is recorded.",
    zh: "您当前有一条待审核申诉，管理员处理后将第一时间通知您。",
  },
  "acc.appealGood": {
    en: "Your account is in good standing with no active restrictions or recorded no-shows. No appeal is needed.",
    zh: "您的账户状态良好，无任何限制或爽约记录，无需提交申诉。",
  },
  "acc.restrictionHistory": {
    en: "Restriction Status & Appeal History",
    zh: "限制状态与申诉历史",
  },
  "acc.restrictionHistorySub": {
    en: "Current standing and past decisions on your appeals.",
    zh: "当前账户状态与历史申诉审核结果。",
  },
  "acc.tempRestriction": { en: "Temporary Restriction:", zh: "临时借阅限制：" },
  "acc.activeUntil": { en: "Active until {date}", zh: "限制至 {date}" },
  "acc.restrictedList": { en: "Restricted Borrowing List:", zh: "受限借阅名单：" },
  "acc.restrictedListYes": {
    en: "Yes (contact admin or appeal)",
    zh: "是（请联系管理员或提交申诉）",
  },
  "acc.noteReason": { en: "Note / Reason:", zh: "备注 / 原因：" },
  "acc.noAppeals": { en: "No appeals submitted yet.", zh: "暂无申诉记录。" },
  "acc.adminNote": { en: "Admin note:", zh: "管理员备注：" },
  "acc.recentNotifications": { en: "Your Recent Notifications", zh: "最近通知" },
  "acc.noNotifications": { en: "No notifications yet.", zh: "暂无通知。" },

  // My Books (Idle Stock Consent)
  "myBooks.title": { en: "My Shared Books", zh: "我的共享书籍" },
  "myBooks.subtitle": {
    en: "Track inspection status, respond to 14-day idle-stock notices, or record explicit consent (Renew Storage, Arrange Retrieval, or Donate).",
    zh: "跟踪入库审核状态、处理 14 天闲置通知，或明确记录您的选择（续存 90 天 / 申请取回 / 捐赠处理）。",
  },
  "myBooks.submitAnother": { en: "Submit Another Book", zh: "再提交一本书" },
  "myBooks.emptyTitle": { en: "You haven't submitted any books yet.", zh: "您还没有提交过共享书籍。" },
  "myBooks.emptySub": {
    en: "Share ordinary printed books (value ≤ original retail price, max 30×25×8 cm) to earn +15 credit score on approval.",
    zh: "提交普通纸质书籍（价值 ≤ 原零售价，最大 30×25×8 cm），审核通过后可获得 +15 信用分。",
  },
  "myBooks.renew": { en: "Renew Storage", zh: "续存 90 天" },
  "myBooks.retrieve": { en: "Arrange Retrieval", zh: "申请取回" },
  "myBooks.donate": { en: "Donate", zh: "捐赠处理" },
  "myBooks.consentLabel": { en: "Consent:", zh: "书主决定：" },
  "myBooks.idleNoticePrefix": {
    en: "Idle-Stock Notice: Flagged on",
    zh: "闲置通知：已于",
  },
  "myBooks.idleNoticeMid": {
    en: "Please record your choice by",
    zh: "标记。请在以下日期前做出选择：",
  },
  "myBooks.idleNoticeSuffix": {
    en: "No automatic disposal occurs without your consent.",
    zh: "未经书主明确同意，系统绝不会自动处理或下架书籍。",
  },
  "myBooks.confirmConsent": {
    en: "Confirm consent for {id}:\n{label}?",
    zh: "确认对 {id} 执行以下操作：\n{label}？",
  },
  "myBooks.renewOk": {
    en: "Storage renewed for {id}. Idle-stock notice cleared.",
    zh: "已为 {id} 续存 90 天，闲置通知已清除。",
  },
  "myBooks.withdrawOk": {
    en: "Recorded {action} consent for {id}. Status updated to WITHDRAWN and shelf freed.",
    zh: "已记录 {id} 的“{action}”决定，书籍已下架并释放书架空间。",
  },

  // My Loans & Simulated Deposit Ledger
  "myLoans.title": { en: "My Reservations & Loans", zh: "我的预约与借阅" },
  "myLoans.subtitle": {
    en: "Manage your active reservations (2 operating-day pickup), active 14-day loans (no renewals in v1), and simulated deposit references.",
    zh: "管理待取书预约（2 个工作日取书）、14 天借阅（v1 暂不支持续借）与模拟押金参考编号。",
  },
  "myLoans.activeSlots": { en: "Active Slots Occupied", zh: "已占用借阅名额" },
  "myLoans.activeRes": { en: "Active Reservations", zh: "待取书预约" },
  "myLoans.activeResSub": {
    en: "Present your Matric No and simulated Deposit Reference ID at the collection desk before the deadline.",
    zh: "请在截止日期前携带学号与模拟押金参考号前往收集点取书。",
  },
  "myLoans.noPendingRes": { en: "No pending reservations.", zh: "当前无待取书预约。" },
  "myLoans.browseAvail": { en: "Browse available books →", zh: "浏览可借阅图书 →" },
  "myLoans.borrowedOverdue": { en: "Borrowed / Overdue", zh: "借阅中 / 已逾期" },
  "myLoans.activeLoans": { en: "Active Loans", zh: "当前借阅" },
  "myLoans.activeLoansSub": {
    en: "Standard loan duration is 14 calendar days from collection.",
    zh: "标准借期为自取书起 14 个自然日。",
  },
  "myLoans.noActiveLoans": { en: "You have no books currently on loan.", zh: "当前没有借阅中的图书。" },
  "myLoans.history": { en: "Loan & Reservation History", zh: "借阅与预约历史" },
  "myLoans.noHistory": { en: "No historical records yet.", zh: "暂无历史记录。" },
  "myLoans.noRenewals": { en: "No renewals in v1", zh: "v1 暂不支持续借" },
  "myLoans.cancelRes": { en: "Cancel Reservation", zh: "取消预约" },
  "myLoans.cancelling": { en: "Cancelling...", zh: "取消中..." },
  "myLoans.cancelConfirm": {
    en: "Cancel your reservation for {id} ({title})? The copy will be returned to AVAILABLE and your simulated deposit released with no no-show penalty.",
    zh: "确认取消对 {id}（《{title}》）的预约？书籍将恢复为“可借阅”，模拟押金将退回且不计爽约。",
  },
  "myLoans.cancelOk": {
    en: "Reservation for {id} cancelled. Book is back to AVAILABLE and simulated deposit refunded.",
    zh: "已取消 {id} 的预约，书籍恢复为“可借阅”，模拟押金已退回。",
  },
  "myLoans.messageAdmin": { en: "Message Admin", zh: "联系管理员" },
  "myLoans.pickupPassed": {
    en: "Pickup deadline passed — awaiting expiry check",
    zh: "已过取书期限 — 等待过期核验",
  },
  "myLoans.timeRemaining": {
    en: "{d}d {h}h remaining",
    zh: "剩余 {d} 天 {h} 小时",
  },
  "myLoans.hoursRemaining": {
    en: "{h}h remaining",
    zh: "剩余 {h} 小时",
  },
  "myLoans.overdueWarning": {
    en: "Overdue by {d} day(s) — return immediately to unblock borrowing.",
    zh: "已逾期 {d} 天 — 请立即归还以解除借阅限制。",
  },
  "myLoans.unexcusedNoShow": { en: "Unexcused No-Show", zh: "无故爽约" },
  "myLoans.damageDispute": { en: "Damage Dispute", zh: "损坏争议" },
  "myLoans.depositBanner": {
    en: "Simulated Deposit Ledger — Reference IDs only; no live payment gateway or real funds.",
    zh: "模拟押金台账 — 仅生成参考编号，不涉及真实支付网关或真实资金。",
  },
  "myLoans.myDeposits": { en: "My Simulated Deposit Records", zh: "我的模拟押金记录" },
  "myLoans.myDepositsSub": {
    en: "Upfront simulated deposit reflects your credit-tier discount off the approved replacement value (stored in integer sen).",
    zh: "预付模拟押金按您的信用等级折扣计算，以整数仙存储并统一显示为 RM XX.XX。",
  },
  "myLoans.noDeposits": { en: "No simulated deposits recorded yet.", zh: "暂无模拟押金记录。" },

  // Notifications
  "notif.title": { en: "Notification & Reminder Center", zh: "通知与提醒中心" },
  "notif.subtitle": {
    en: "Track reservation notices, due-date reminders, idle-stock consents, and restriction alerts.",
    zh: "查看预约通知、到期提醒、闲置确认及借阅限制提醒。",
  },
  "notif.sweepTitle": { en: "Admin Due-Date Reminder Sweep", zh: "管理员到期提醒扫描" },
  "notif.sweepSub": {
    en: "Generates deduplicated alerts for loans due in 3 days (REMINDER_3D), due today (REMINDER_DUE), and overdue loans (OVERDUE_ALERT).",
    zh: "自动扫描并去重生成到期前 3 天提醒、今日到期提醒与逾期警报。",
  },
  "notif.sweepBtn": { en: "Run Due-Date Reminder Sweep", zh: "运行到期提醒扫描" },
  "notif.sweeping": { en: "Sweeping...", zh: "正在扫描..." },
  "notif.sweepOk": {
    en: "Sweep complete: {total} alert(s) created (3-Day: {d3}, Due Today: {due}, Overdue: {od}).",
    zh: "扫描完成：共生成 {total} 条提醒（3天提醒：{d3}，今日到期：{due}，逾期警报：{od}）。",
  },
  "notif.sweepOkWithEmails": {
    en: "Sweep complete: {total} alert(s) (3-Day: {d3}, Due Today: {due}, Overdue: {od}) & {emails} email(s) dispatched.",
    zh: "扫描完成：共生成 {total} 条站内提醒（3天提醒：{d3}，今日到期：{due}，逾期警报：{od}）并发送 {emails} 封校园邮件。",
  },
  "notif.markRead": { en: "Mark as read", zh: "标为已读" },
  "notif.markAllRead": { en: "Mark all as read", zh: "全部标为已读" },
  "notif.markedAllOk": {
    en: "Marked {n} notification(s) as read.",
    zh: "已将 {n} 条通知标为已读。",
  },
  "notif.empty": { en: "No notifications right now.", zh: "当前暂无通知。" },
  "notif.emptyUnread": { en: "No unread notifications right now.", zh: "当前暂无未读通知。" },

  // In-App Messaging
  "msg.title": { en: "In-App Messages", zh: "站内消息" },
  "msg.subtitle": {
    en: "Privacy-preserving inquiries linked to book copies and loans (no personal phone numbers displayed).",
    zh: "隐私保护的站内咨询（关联书籍与借阅记录，不展示个人手机号码）。",
  },
  "msg.guardrail": {
    en: "In-app messaging is for inquiries only. Book pickup, return condition inspection, and simulated deposits must still be completed at the Campus Collection Point.",
    zh: "站内消息仅用于沟通咨询。取书、归还书况检查以及模拟押金确认仍须在校园收集点线下完成。",
  },
  "msg.conversations": { en: "Conversations", zh: "会话列表" },
  "msg.noConversations": { en: "No conversations yet.", zh: "暂无会话记录。" },
  "msg.selectThread": {
    en: "Select a conversation from the left to view messages.",
    zh: "请从左侧选择一个会话以查看消息。",
  },
  "msg.placeholder": { en: "Type your inquiry message...", zh: "输入咨询内容..." },
  "msg.send": { en: "Send", zh: "发送" },
  "msg.sending": { en: "Sending...", zh: "发送中..." },
  "msg.noMessagesYet": {
    en: "No messages in this thread yet. Start the conversation below.",
    zh: "当前会话暂无消息，请在下方发送第一条咨询。",
  },

  // SDG 12 Impact Panel
  "sdg.title": {
    en: "UN SDG 12 (Target 12.5) Sustainability Impact",
    zh: "联合国 SDG 12（目标 12.5）可持续影响",
  },
  "sdg.subtitle": {
    en: "Waste prevention through circular printed-book reuse across USM cohorts.",
    zh: "通过理科大学校园纸质教材循环复用减少资源浪费。",
  },
  "sdg.reuses": { en: "Completed Book Reuses", zh: "已完成循环复用次数" },
  "sdg.reusesSub": {
    en: "{n} total circulations (incl. active loans)",
    zh: "累计流转 {n} 次（含借阅中）",
  },
  "sdg.costSaved": { en: "Est. Student Cost Saved", zh: "预计节省学生购书费" },
  "sdg.costSavedSub": {
    en: "Sum of approved replacement values of reused books",
    zh: "按已复用图书核定价值累计",
  },
  "sdg.paperSaved": { en: "Est. Paper Waste Prevented", zh: "预计减少纸张浪费" },
  "sdg.paperSavedSub": {
    en: "Estimated at 0.5 kg paper per reused textbook",
    zh: "按每复用 1 本教材减少 0.5 kg 纸张估算",
  },
  "sdg.byCategory": { en: "Books by Category", zh: "图书分类分布" },
  "sdg.byStatus": { en: "Inventory Breakdown by Status", zh: "库存状态分布" },
  "sdg.exploreLink": { en: "Explore Reusable Catalogue →", zh: "浏览可复用图书目录 →" },

  // Admin Overview & Common
  "adm.overviewTitle": {
    en: "Admin Overview & SDG 12 Dashboard",
    zh: "管理总览与 SDG 12 仪表板",
  },
  "adm.overviewSub": {
    en: "Live campus operations, simulated deposit totals, sustainability impact, and CSV reports.",
    zh: "实时校园运营、模拟押金统计、可持续发展影响与 CSV 报表导出。",
  },
  "adm.studentOnlyNotice": {
    en: "Student-only workflow pages are separate from Administrator accounts. You have been redirected to Admin Overview.",
    zh: "学生专属页面与管理员账户相互独立，已为您跳转回管理总览。",
  },
  "adm.kpiActiveCopies": { en: "Total Active Copies", zh: "有效馆藏副本" },
  "adm.kpiActiveCopiesSub": {
    en: "{avail} available · {total} total registered",
    zh: "{avail} 本可借 · 共 {total} 本登记",
  },
  "adm.kpiOnLoan": { en: "Currently On Loan", zh: "当前借阅中" },
  "adm.kpiOverdue": { en: "Overdue & Escalations", zh: "逾期与升级处理" },
  "adm.kpiOverdueSub": {
    en: "{n} pending student appeal(s)",
    zh: "{n} 条待审核学生申诉",
  },
  "adm.kpiPending": { en: "Pending Inspections", zh: "待入库审核" },
  "adm.openIntakeLink": { en: "Open intake queue →", zh: "进入入库审核 →" },
  "adm.kpiIdle": { en: "Idle Books (≥ 90d)", zh: "闲置书籍 (≥ 90天)" },
  "adm.openIdleLink": { en: "Review idle stock →", zh: "审核闲置书籍 →" },
  "adm.kpiDeposits": { en: "Active Simulated Deposits", zh: "托管中模拟押金" },
  "adm.kpiDepositsSub": {
    en: "{n} refund(s) pending ({amt})",
    zh: "{n} 笔待退款（{amt}）",
  },
  "adm.overdueSnapshot": { en: "Overdue & Escalation Snapshot", zh: "逾期与升级快照" },
  "adm.openCircLink": { en: "Open Circulation Desk →", zh: "打开借还服务台 →" },
  "adm.latestAudit": { en: "Latest Audit Log Entries", zh: "最新审计日志" },
  "adm.fullAuditLink": { en: "Full Audit Trail →", zh: "完整审计日志 →" },
  "adm.exportCirc": { en: "Export Circulation CSV", zh: "导出借还报表 CSV" },
  "adm.exportDep": { en: "Export Deposit Ledger CSV", zh: "导出押金台账 CSV" },

  // Admin Deposits
  "dep.title": { en: "Simulated Deposit Management", zh: "模拟押金管理" },
  "dep.subtitle": {
    en: "Confirm simulated deposits, process refunds, and resolve damage disputes. Every change writes to AuditLog.",
    zh: "确认模拟押金、处理退款及解决损坏争议，所有变动均写入审计日志。",
  },
  "dep.kpiHeld": {
    en: "Active Held (CONFIRMED + REFUND_PENDING)",
    zh: "托管总额（已确认 + 待退款）",
  },
  "dep.kpiRequired": { en: "Required (Pending Pickup)", zh: "待确认（取书前）" },
  "dep.kpiRefundPending": { en: "Refunds Pending", zh: "待退款金额" },
  "dep.kpiRefunded": { en: "Total Refunded", zh: "累计已退款" },
  "dep.searchPlaceholder": {
    en: "Search Ref ID, Copy ID, or student...",
    zh: "搜索参考编号、副本编号或学生...",
  },
  "dep.confirmBtn": { en: "Confirm Deposit", zh: "确认押金" },
  "dep.refundBtn": { en: "Process Refund → REFUNDED", zh: "办理退款 → 已退款" },
  "dep.resolveBtn": { en: "Resolve Dispute", zh: "解决争议" },
  "dep.resolveTitle": { en: "Resolve Dispute", zh: "解决押金争议" },
  "dep.settlementNotesLabel": {
    en: "Settlement Notes (required, min 5 characters)",
    zh: "结算说明（必填，至少 5 个字符）",
  },
  "dep.settlementNotesPlaceholder": {
    en: "Describe dispute settlement decision (e.g. minor wear accepted, partial simulated deduction settled with owner agreement)...",
    zh: "请填写争议处理结论（例如：经书主同意接受轻微磨损并结算）...",
  },
  "dep.nextCopyStatus": { en: "Next Status for Book Copy", zh: "书籍副本后续状态" },
  "dep.nextAvail": { en: "Return copy to AVAILABLE", zh: "恢复为可借阅" },
  "dep.nextWithdrawn": { en: "Move copy to WITHDRAWN (release shelf)", zh: "设为已下架（释放书架）" },
  "dep.nextKeep": { en: "Keep UNDER_REVIEW", zh: "保持审查中" },
  "dep.settleSubmit": {
    en: "Settle Dispute → DISPUTED_SETTLED",
    zh: "结算争议 → 争议已结算",
  },
  "dep.noMatches": { en: "No simulated deposits match your filters.", zh: "未找到匹配的模拟押金记录。" },
  "dep.updatedOk": {
    en: "Updated {ref} to {status} and logged to AuditLog.",
    zh: "已将 {ref} 更新为“{status}”并写入审计日志。",
  },

  // Admin Users & Appeals
  "users.title": { en: "Users, Restrictions & Appeals", zh: "用户、限制与申诉管理" },
  "users.subtitle": {
    en: "Review student appeals, enforce 7-day restrictions after 2 unexcused no-shows, and manage the internal restricted list.",
    zh: "审核学生申诉、在 2 次无故爽约后实施 7 天借阅限制，以及管理内部受限名单。",
  },
  "users.pendingAppeals": { en: "Pending Appeals", zh: "待审核申诉" },
  "users.pendingAppealsSub": {
    en: "Approving an appeal clears active restrictions and resets the student's 60-day no-show count.",
    zh: "批准申诉将自动解除限制并重置近 60 天爽约次数。",
  },
  "users.noPendingAppeals": { en: "No pending appeals right now.", zh: "当前无待审核申诉。" },
  "users.adminNotesPlaceholder": {
    en: "Admin review notes (recorded in AuditLog)...",
    zh: "管理员审核意见（写入审计日志）...",
  },
  "users.approveClear": { en: "Approve & Clear", zh: "批准并解除限制" },
  "users.reject": { en: "Reject", zh: "拒绝" },
  "users.tableTitle": {
    en: "Student Accounts & Non-Public Restricted List",
    zh: "学生账户与内部受限名单",
  },
  "users.tableSub": {
    en: "Track 60-day no-shows, apply a 7-day restriction after 2 no-shows, or manage restricted-list status.",
    zh: "追踪 60 天爽约次数、实施 7 天限制或管理内部受限名单。",
  },
  "users.colStudent": { en: "Student", zh: "学生" },
  "users.colEligibility": { en: "Eligibility & Slots", zh: "借阅资格与名额" },
  "users.colNoShows": { en: "No-Shows (60d)", zh: "爽约次数 (60天)" },
  "users.colRestriction": { en: "Restriction Status", zh: "限制状态" },
  "users.eligibleBadge": { en: "Eligible", zh: "可借阅" },
  "users.blockedBadge": { en: "Blocked", zh: "受限" },
  "users.addNoShow": { en: "+1 No-Show", zh: "+1 爽约" },
  "users.resetNoShow": { en: "Reset", zh: "重置" },
  "users.temp7d": { en: "7d Restriction:", zh: "7天限制：" },
  "users.restrictedListLabel": { en: "Restricted List:", zh: "受限名单：" },
  "users.yesInternal": { en: "YES (Internal)", zh: "是（内部名单）" },
  "users.reasonPlaceholder": {
    en: "Reason (required for restricted list)...",
    zh: "原因（加入受限名单时必填）...",
  },
  "users.apply7d": { en: "Apply 7-Day Restriction", zh: "应用 7 天限制" },
  "users.apply7dTitle": {
    en: "Requires at least 2 unexcused no-shows within 60 days",
    zh: "需在 60 天内至少有 2 次无故爽约",
  },
  "users.clear7d": { en: "Clear 7d", zh: "解除7天限制" },
  "users.addRestrictedList": { en: "Add Restricted List", zh: "加入受限名单" },
  "users.removeRestrictedList": { en: "Remove Restricted List", zh: "移出受限名单" },
  "users.reviewedHistory": { en: "Reviewed Appeals History", zh: "已审核申诉历史" },

  // Admin Inventory
  "inv.title": { en: "Intake Approval & Inventory", zh: "入库审核与库存管理" },
  "inv.subtitle": {
    en: "Inspect pending submissions, assign unique CBS Copy IDs & shelf locations, or inspect full copy histories.",
    zh: "核验待审核提交、分配唯一 CBS 副本编号与书架位置，或查看完整流转历史。",
  },
  "inv.pendingQueue": { en: "Pending Intake Inspection", zh: "待审核入库队列" },
  "inv.pendingQueueSub": {
    en: "Assign a unique Copy ID, verify retail price & condition grade, confirm value (≤ retail price), and assign a shelf location to approve (+15 credit score to owner).",
    zh: "分配唯一副本编号、核对原零售价与成色等级、核定价值（≤ 原零售价）并指定书架后批准上架（书主 +15 信用分）。",
  },
  "inv.allInspected": { en: "All submitted copies have been inspected.", zh: "所有提交副本均已完成审核。" },
  "inv.assignCopyId": { en: "Assign Copy ID", zh: "分配副本编号" },
  "inv.confirmValue": { en: "Approved Value (RM ≤ Retail)", zh: "核定价值 (RM ≤ 零售价)" },
  "inv.approveBtn": { en: "Approve → AVAILABLE", zh: "批准 → 可借阅" },
  "inv.rejectPlaceholder": {
    en: "Rejection reason if copy fails physical inspection...",
    zh: "若实体检查不合格，请填写拒绝原因...",
  },
  "inv.rejectBtn": { en: "Reject Submission", zh: "拒绝入库" },
  "inv.allCopies": { en: "All Inventory Copies", zh: "全部库存副本" },
  "inv.allCopiesSub": {
    en: "Update shelf locations or inspect full loan and audit history for any copy.",
    zh: "更新书架位置或查看任意副本的借阅与审计历史。",
  },
  "inv.colHistory": { en: "History", zh: "历史" },
  "inv.inspectBtn": { en: "Inspect", zh: "查看历史" },
  "inv.loanHistory": { en: "Loan History", zh: "借阅历史" },
  "inv.auditEntries": { en: "Audit Log Entries", zh: "审计日志记录" },
  "inv.noLoans": { en: "No loans recorded for this copy.", zh: "该副本暂无借阅记录。" },
  "inv.noAudit": { en: "No audit entries linked to this copy ID yet.", zh: "该副本暂无关联审计记录。" },

  // Admin Idle Stock
  "idle.title": { en: "90-Day Idle-Stock Review", zh: "90天闲置书籍审核" },
  "idle.subtitle": {
    en: "Identify AVAILABLE books unloaned for ≥ 90 days, send 14-day owner notices, and enforce explicit consent before withdrawal.",
    zh: "筛选超过 90 天未借出的可借阅图书，发送 14 天书主通知，严禁未经同意自动下架。",
  },
  "idle.ruleBanner": {
    en: "Strict No-Automatic-Disposal Rule: A book may only transition to WITHDRAWN after the owner explicitly records RETRIEVE or DONATE consent via /my-books.",
    zh: "严禁自动处置规则：仅当书主在 /my-books 明确记录“申请取回”或“捐赠处理”同意后，书籍才可变为“已下架”。",
  },
  "idle.candidatesTitle": { en: "90-Day Idle-Stock Candidates", zh: "90 天闲置候选书籍" },
  "idle.candidatesSub": {
    en: "AVAILABLE copies with no loan for ≥ 90 days (or flagged awaiting owner response).",
    zh: "≥ 90 天未借出的可借阅副本（或已通知等待书主回复）。",
  },
  "idle.empty": {
    en: "No AVAILABLE books currently exceed the 90-day idle threshold.",
    zh: "当前没有超过 90 天未借出的可借阅书籍。",
  },
  "idle.colDuration": { en: "Idle Duration", zh: "闲置时长" },
  "idle.colNotice": { en: "14-Day Notice", zh: "14天通知" },
  "idle.colConsent": { en: "Owner Consent", zh: "书主决定" },
  "idle.notFlagged": { en: "Not yet flagged", zh: "尚未通知" },
  "idle.flaggedOn": { en: "Flagged {date}", zh: "已于 {date} 标记" },
  "idle.deadline": { en: "Deadline: {date}", zh: "截止：{date}" },
  "idle.flagBtn": {
    en: "Flag Idle & Notify Owner (14-Day Window)",
    zh: "标记闲置并通知书主（14天窗口）",
  },
  "idle.withdrawOkBtn": {
    en: "Complete Withdrawal (Consented)",
    zh: "完成下架（已获同意）",
  },
  "idle.withdrawBlockedBtn": {
    en: "Withdraw (Blocked — Needs Consent)",
    zh: "下架（已拦截 — 需书主同意）",
  },
  "idle.withdrawnTitle": {
    en: "Withdrawn via Owner Consent",
    zh: "经书主同意已下架书籍",
  },

  // Admin Circulation Desk
  "circ.title": { en: "Circulation Desk", zh: "借还服务台" },
  "circ.subtitle": {
    en: "Issue reserved copies (14 days, no renewals in v1), expire uncollected holds, inspect returns side-by-side, and escalate overdue loans.",
    zh: "发书核验（14天，v1不可续借）、过期清理、并排书况归还验收及逾期升级处理。",
  },
  "circ.tabCollect": { en: "Collect / Issue", zh: "取书 / 发书" },
  "circ.tabExpiry": { en: "Expiry & No-Shows", zh: "过期与爽约" },
  "circ.tabReturn": { en: "Return Inspection", zh: "归还验收" },
  "circ.tabOverdue": { en: "Overdue & Escalation", zh: "逾期与升级" },
  "circ.collectTitle": { en: "Collect / Issue Reserved Books", zh: "核验发书（已预约）" },
  "circ.collectSub": {
    en: "Verify student Matric No & Copy ID to confirm simulated deposit (CONFIRMED) and issue for 14 calendar days.",
    zh: "核对学生学号与副本编号，确认模拟押金并借出 14 个自然日。",
  },
  "circ.noReservations": { en: "No active reservations waiting for pickup.", zh: "当前无待取书预约。" },
  "circ.verifyCopyId": { en: "Verify Copy ID", zh: "核验副本编号" },
  "circ.verifyMatric": { en: "Verify Student Matric No", zh: "核验学生学号" },
  "circ.issueBtn": { en: "Confirm Deposit & Issue (14d)", zh: "确认押金并发书 (14天)" },
  "circ.pastDeadline": { en: "(PAST DEADLINE)", zh: "（已过截止）" },
  "circ.expiryTitle": { en: "Expire Uncollected Reservations", zh: "清理未取书过期预约" },
  "circ.expirySub": {
    en: "Finds RESERVED records past pickupDeadline, marks EXPIRED + unexcused no-show, releases books to AVAILABLE, and increments borrower's 60-day no-show count.",
    zh: "扫描超过取书截止的预约，设为已过期并计入无故爽约，释放图书为可借阅。",
  },
  "circ.runExpiryBtn": { en: "Run Expiry Check", zh: "运行过期检查" },
  "circ.running": { en: "Running...", zh: "运行中..." },
  "circ.pastPickupCount": {
    en: "Currently past pickup deadline:",
    zh: "当前已过取书截止的预约数：",
  },
  "circ.flaggedReviewTitle": {
    en: "Students Flagged for Review (≥ 2 No-Shows in 60d)",
    zh: "待审查学生（60 天内 ≥ 2 次爽约）",
  },
  "circ.openUsersLink": { en: "Open Users & Appeals →", zh: "打开用户与申诉 →" },
  "circ.noFlagged": {
    en: "No students currently have 2 or more unexcused no-shows in the past 60 days.",
    zh: "当前无学生在近 60 天内累计 2 次及以上无故爽约。",
  },
  "circ.reviewInUsers": { en: "Review in Users", zh: "前往审查" },
  "circ.returnTitle": {
    en: "Active & Overdue Loans — Return Inspection",
    zh: "借阅中与逾期图书 — 归还验收",
  },
  "circ.returnSub": {
    en: "Open side-by-side intake vs. return comparison to return OK (AVAILABLE + REFUND_PENDING) or flag damage dispute (UNDER_REVIEW + DISPUTED_SETTLED).",
    zh: "打开入库与归还照片对比：验收合格恢复可借并进入待退款，或标记损坏争议。",
  },
  "circ.noLoansOut": { en: "No loans currently out for return inspection.", zh: "当前无待归还验收的借阅记录。" },
  "circ.inspectReturnBtn": { en: "Inspect Return", zh: "归还验收" },
  "circ.overdueTitle": {
    en: "Overdue Monitoring & 14-Day Escalation Queue",
    zh: "逾期监控与 14 天升级队列",
  },
  "circ.overdueSub": {
    en: "Past-due ON_LOAN items are automatically marked OVERDUE. Loans ≥ 14 days overdue appear in the Escalation Queue.",
    zh: "到期未还图书将自动标为已逾期；逾期 ≥ 14 天进入升级处理队列。",
  },
  "circ.syncOverdueBtn": { en: "Sync Overdue Statuses", zh: "同步逾期状态" },
  "circ.escalationQueue": {
    en: "Escalation Queue — ≥ 14 Days Overdue",
    zh: "升级处理队列 — 逾期 ≥ 14 天",
  },
  "circ.noEscalation": { en: "No loans are currently 14 or more days overdue.", zh: "当前无逾期 14 天及以上的记录。" },
  "circ.escalateBtn": { en: "Escalate & Restrict User", zh: "升级并加入受限名单" },
  "circ.escalatedDone": { en: "Escalated & Restricted", zh: "已升级并受限" },
  "circ.allOverdue": { en: "All Overdue Loans", zh: "全部逾期借阅" },
  "circ.noOverdue": { en: "No overdue loans right now.", zh: "当前无逾期借阅。" },
  "circ.modalReturnTitle": { en: "Return Inspection:", zh: "归还书况验收：" },
  "circ.intakeCond": { en: "Original Intake Condition", zh: "原始入库书况" },
  "circ.returnCond": { en: "Return Condition (Now)", zh: "归还时书况（当前）" },
  "circ.uploadReturnPhoto": { en: "Upload Return Photo", zh: "上传归还照片" },
  "circ.returnNotesPlaceholder": {
    en: "Describe condition on return (e.g. Clean, matches intake photo — OR — water stain on back cover)...",
    zh: "请填写归还书况描述（例如：整洁与入库照片一致，或封底有水渍）...",
  },
  "circ.flagDisputeBtn": {
    en: "Flag Damaged / Disputed (UNDER_REVIEW)",
    zh: "标记损坏/争议（审查中）",
  },
  "circ.returnOkBtn": {
    en: "Condition OK (AVAILABLE + REFUND_PENDING)",
    zh: "验收合格（可借阅 + 待退款）",
  },

  // Admin Audit Trail
  "adm.auditTitle": { en: "System Audit Trail", zh: "系统审计日志" },
  "adm.auditSub": {
    en: "Chronological, immutable accountability log across all 4 modules ({n} matching entries).",
    zh: "覆盖全部 4 个模块的可追溯操作日志（共匹配 {n} 条记录）。",
  },
  "audit.searchPlaceholder": {
    en: "Search summary, entity ID, action...",
    zh: "搜索摘要、实体编号、操作类型...",
  },
  "audit.empty": { en: "No audit log entries match your filters.", zh: "未找到匹配的审计日志。" },

  // Admin Demo Tools
  "adm.demoTitle": { en: "Demo Simulation Toolbar", zh: "演示模拟工具栏" },
  "adm.demoSub": {
    en: "Evaluation and rehearsal helpers for demonstrating time-based rules during your USM CAT304 presentation.",
    zh: "用于 USM CAT304 汇报演练与测试时间驱动规则的演示辅助工具。",
  },
  "adm.demoBanner": {
    en: "Evaluation & Presentation Only: This Demo Simulation Toolbar fast-forwards time-based rules and resets the demo database safely for live rehearsals. All simulated actions are prefixed with [DEMO] in the Audit Trail.",
    zh: "仅限评估与汇报演示使用：此工具栏可快进时间规则（取书超时、逾期、90天闲置）并安全重置演示数据库。所有模拟操作在审计日志中均带有 [DEMO] 标记。",
  },
  "demo.card1Title": {
    en: "1. Database Control (Empty vs. Demo Data)",
    zh: "1. 数据库状态切换（空库 / 演示数据）",
  },
  "demo.card1Desc": {
    en: "Toggle cleanly between an empty clean-slate database (0 books, 0 loans, Admin kept signed in) and the full seeded demo dataset (3 students, 15 books, loans, deposits, messages & email logs).",
    zh: "在初始空库（0 图书、0 借阅，保留管理员登录）与完整演示数据集（3 名学生、15 本图书、借阅、押金、消息及邮件日志）之间一键切换。",
  },
  "demo.card1Btn": {
    en: "Load / Reset Demo Data",
    zh: "一键导入演示数据",
  },
  "demo.clearEmptyBtn": {
    en: "Clear to Empty (0 Data)",
    zh: "清空为初始空库（0 数据）",
  },
  "demo.clearing": { en: "Clearing...", zh: "清空中..." },
  "demo.resetting": { en: "Loading...", zh: "导入中..." },
  "demo.resetConfirm": {
    en: "Load/reset the database to the full seeded demo dataset? Your Admin session will remain signed in.",
    zh: "确定重新导入完整演示数据集吗？管理员登录状态将保持有效。",
  },
  "demo.clearConfirm": {
    en: "Clear all student accounts, books, loans, deposits, appeals, messages, notifications, and logs to an empty clean-slate database (0 data)? Your Admin account will remain signed in.",
    zh: "确定清空所有学生账户、图书、借阅、押金、申诉、消息、通知与日志，恢复为 0 数据的初始空库吗？管理员账户将保留并保持登录。",
  },
  "demo.clearSuccess": {
    en: "Database cleared to empty clean-slate state (0 books, 0 loans). Admin account kept signed in.",
    zh: "数据库已清空为初始空库（0 图书、0 借阅），管理员登录状态保持有效。",
  },
  "demo.loadSuccess": {
    en: "Demo data loaded: {users} users, {books} books, {loans} loans, {deposits} deposits.",
    zh: "演示数据已导入：{users} 位用户、{books} 本图书、{loans} 笔借阅、{deposits} 笔模拟押金。",
  },
  "demo.checkKpis": { en: "Check Dashboard KPIs →", zh: "查看仪表板指标 →" },
  "demo.card2Title": {
    en: "2. Simulate Pickup Timeout (+3 Operating Days)",
    zh: "2. 模拟取书超时（+3 个工作日）",
  },
  "demo.card2Desc": {
    en: "Shifts the selected RESERVED loan's pickup deadline back by 3 operating days (skipping weekends) so you can immediately run Expiry Check & trigger 60-day no-show tracking.",
    zh: "将所选“已预约”记录的取书截止时间回退 3 个工作日（跳过周末），以便立即演示过期检查与 60 天爽约追踪。",
  },
  "demo.card2Btn": {
    en: "Simulate Pickup Timeout (+3 Operating Days)",
    zh: "模拟取书超时 (+3 个工作日)",
  },
  "demo.openExpiry": { en: "Open Expiry Check →", zh: "前往过期检查 →" },
  "demo.noReserved": { en: "No RESERVED loans available", zh: "当前无已预约记录" },
  "demo.card3Title": {
    en: "3. Simulate Overdue (+15 Days)",
    zh: "3. 模拟逾期（+15 天）",
  },
  "demo.card3Desc": {
    en: "Moves an active ON_LOAN record to 15 days past due (OVERDUE on both loan & copy), sending an alert so you can demonstrate blocking, reminder sweeps, and 14-day escalation.",
    zh: "将所选“借阅中”记录推进为逾期 15 天并发送警报，便于立即演示借阅拦截、提醒扫描与 14 天升级。",
  },
  "demo.card3Btn": {
    en: "Simulate Overdue (+15 Days)",
    zh: "模拟逾期 (+15 天)",
  },
  "demo.openEscalation": { en: "Open Escalation Queue →", zh: "前往升级队列 →" },
  "demo.noOnLoan": { en: "No ON_LOAN records available", zh: "当前无借阅中记录" },
  "demo.card4Title": {
    en: "4. Simulate 90-Day Idle Book",
    zh: "4. 模拟 90 天闲置书籍",
  },
  "demo.card4Desc": {
    en: "Sets the selected AVAILABLE book's lastLoanedAt to 95 days ago and clears prior idle flags so you can immediately demonstrate idle flagging and 14-day owner consent withdrawal.",
    zh: "将所选“可借阅”书籍的上次借出时间设为 95 天前，以便立即演示闲置标记与 14 天书主同意流程。",
  },
  "demo.card4Btn": {
    en: "Simulate 90-Day Idle Book",
    zh: "模拟 90 天闲置书籍",
  },
  "demo.openIdle": { en: "Open Idle Stock →", zh: "前往闲置审核 →" },
  "demo.noAvail": { en: "No AVAILABLE books", zh: "当前无可借阅书籍" },
  "demo.simulating": { en: "Simulating...", zh: "模拟中..." },

  // Retail-Price Valuation & Condition Calculator
  "val.retailPrice": { en: "Original Retail Price (RM)", zh: "原零售价 (RM)" },
  "val.retailPriceRequired": { en: "Original Retail Price (RM) *", zh: "原零售价 (RM) *" },
  "val.conditionGrade": { en: "Condition Grade", zh: "实体成色等级" },
  "val.conditionGradeRequired": { en: "Condition Grade *", zh: "实体成色等级 *" },
  "val.errMinRetail": {
    en: "Original retail price must be at least RM 1.00.",
    zh: "原零售价至少为 RM 1.00。",
  },
  "val.calcTitle": {
    en: "Suggested Replacement Value Calculator",
    zh: "建议赔付价值计算器",
  },
  "val.calcFormula": {
    en: "Depreciation rate: Like New 75% · Good 55% · Fair 35% of original retail price",
    zh: "折旧比例：近乎全新 75% · 良好 55% · 一般 35%（按原零售价计算）",
  },
  "val.suggestedLabel": { en: "Suggested value:", zh: "建议折旧估值：" },
  "val.applySuggested": { en: "Apply Suggested Value", zh: "一键应用建议值" },
  "val.exceedsRetailWarn": {
    en: "Entered value exceeds the original retail price cap!",
    zh: "当前输入金额已超过原零售价上限！",
  },
  "val.retailShort": { en: "Retail", zh: "原价" },
  "val.approvedShort": { en: "Approved", zh: "核定" },

  // Credit Score & Tiered Deposit Discount Engine
  "credit.scoreLabel": { en: "Credit Score", zh: "信用分" },
  "credit.tierLabel": { en: "Deposit Tier", zh: "押金折扣等级" },
  "credit.discountOff": { en: "{p}% off deposit", zh: "押金立减 {p}%" },
  "credit.discountFull": { en: "0% discount (full 100%)", zh: "无折扣（全额 100%）" },
  "credit.payPercent": { en: "Pay {p}% upfront", zh: "预付 {p}%" },
  "credit.yourDepositTitle": {
    en: "Your Tiered Simulated Deposit",
    zh: "您的信用分级模拟押金",
  },
  "credit.baseValue": { en: "Approved Value (Base)", zh: "核定赔付价值（原价）" },
  "credit.discountApplied": { en: "Credit Tier Discount", zh: "信用等级折扣" },
  "credit.payableDeposit": { en: "Payable Simulated Deposit", zh: "应付模拟押金" },
  "credit.liabilityNote": {
    en: "Liability Note: Credit-score discounts reduce the upfront simulated deposit only; full replacement liability still follows the approved replacement value in case of loss or damage.",
    zh: "责任说明：信用分折扣仅减免借阅前的模拟预付押金；若发生图书遗失或损坏，全额赔付责任仍以核定赔付价值为准。",
  },
  "credit.highRiskNotice": {
    en: "High Risk (< 60): Borrowing books valued above RM 100.00 is blocked until your score improves.",
    zh: "高风险（低于 60 分）：在信用分恢复至 60 分前，无法预约核定价值超过 RM 100.00 的图书。",
  },
  "credit.rulesTitle": { en: "Credit Score Rules (0 – 150)", zh: "信用分规则说明（0 – 150）" },
  "credit.tiersSummary": {
    en: "Trusted ≥120 (40% off) · Standard 90–119 (20% off) · Watchlist 60–89 (0% off) · High Risk <60 (0% off, blocks > RM 100)",
    zh: "高信用 ≥120（减40%）· 标准 90–119（减20%）· 观察 60–89（全额）· 高风险 <60（全额，限制 > RM 100）",
  },
  "credit.deltasSummary": {
    en: "Clean on-time return +10 · Book approved +15 · No-show expiry -15 · Overdue return -20 · 14d escalation -20 · Damage dispute -30",
    zh: "按时完好归还 +10 · 提交新书通过 +15 · 无故爽约过期 -15 · 逾期归还 -20 · 逾期14天升级 -20 · 损坏争议 -30",
  },
  "credit.colScoreTier": { en: "Credit Score & Tier", zh: "信用分与等级" },
  "credit.colBaseDiscount": { en: "Base / Discount", zh: "核定价值 / 折扣" },
  "credit.colPayable": { en: "Payable Deposit", zh: "应付模拟押金" },
  "credit.tierDiscountShort": { en: "-{p}%", zh: "减{p}%" },

  // USM Campus Identity Binding & Physical Matric Card Verification
  "campus.verifiedBadge": { en: "USM Verified", zh: "已验证校内身份" },
  "campus.unverifiedBadge": { en: "Unverified", zh: "未验证校内身份" },
  "campus.emailDomainHint": {
    en: "Must end with @student.usm.my",
    zh: "必须使用 @student.usm.my 校内邮箱",
  },
  "campus.emailDomainErr": {
    en: "Student email must end with @student.usm.my.",
    zh: "学生邮箱必须以 @student.usm.my 结尾。",
  },
  "campus.immutableNote": {
    en: "Your USM email and Matric No. are permanently bound to prevent duplicate accounts and credit-score farming.",
    zh: "您的 USM 邮箱与学号将在注册后永久绑定，不可自行修改，以防重复注册与刷取信用分。",
  },
  "campus.inboxTitle": {
    en: "Simulated USM Student Inbox",
    zh: "模拟 USM 学生邮箱收件箱",
  },
  "campus.inboxDisclaimer": {
    en: "Simulated campus email delivery for prototype demonstration (no live SMTP/SSO). Verify your account using the 6-digit code below:",
    zh: "原型演示用模拟校内邮件投递（无真实 SMTP/SSO）。请使用下方 6 位验证码完成校内身份验证：",
  },
  "campus.otpCodeLabel": { en: "Verification Code (OTP)", zh: "验证码 (OTP)" },
  "campus.otpExpires": { en: "Expires at {time}", zh: "有效期至 {time}" },
  "campus.otpExpired": {
    en: "This OTP has expired. Click Resend OTP to generate a new 6-digit code.",
    zh: "验证码已过期，请点击“重新发送验证码”生成新的 6 位验证码。",
  },
  "campus.otpInputLabel": { en: "Enter 6-Digit OTP Code", zh: "输入 6 位验证码" },
  "campus.otpInputPlaceholder": { en: "e.g. 123456", zh: "例如：123456" },
  "campus.verifyBtn": { en: "Verify Campus Email", zh: "验证校内邮箱" },
  "campus.verifying": { en: "Verifying...", zh: "验证中..." },
  "campus.resendBtn": { en: "Resend OTP", zh: "重新发送验证码" },
  "campus.resending": { en: "Sending...", zh: "发送中..." },
  "campus.resendOk": {
    en: "A new 6-digit simulated OTP has been delivered to your inbox above.",
    zh: "新的 6 位模拟验证码已投递至上方模拟收件箱。",
  },
  "campus.verifiedOk": {
    en: "USM campus identity verified! Borrowing reservations are now unlocked.",
    zh: "USM 校内身份验证成功！您现在可以正常预约借阅图书。",
  },
  "campus.continueToAccount": { en: "Continue to My Account →", zh: "前往我的账户 →" },
  "campus.pendingBannerTitle": {
    en: "Campus Verification Required",
    zh: "请完成校内身份验证",
  },
  "campus.pendingBannerDesc": {
    en: "Your account is not yet USM Verified. Complete the 6-digit OTP check below to unlock book reservations.",
    zh: "您的账户尚未验证 USM 校内身份。完成下方 6 位 OTP 验证后即可解锁图书预约功能。",
  },
  "circ.borrowerIdentityTitle": {
    en: "Borrower Identity Verification",
    zh: "借阅人校内身份核验",
  },
  "circ.matricCardCheckbox": {
    en: "Verified physical USM Matric Card matches borrower's name and Matric No. (no proxy/account sharing)",
    zh: "已核对实体 USM 学生证（Matric Card）与预约人姓名及学号一致（非代领或转借账号）",
  },
  "circ.matricCardRequiredHint": {
    en: "Confirm physical USM Matric Card inspection above to enable issuing.",
    zh: "请先勾选上方实体学生证核对确认项，方可发书。",
  },

  // Dual-Mode Campus Email Reminders & .ics Calendar Export
  "email.adminTabOverview": { en: "Overview & SDG 12", zh: "总览与 SDG 12" },
  "email.adminTabLog": { en: "Campus Email Log", zh: "校园邮件记录" },
  "email.logSubtitle": {
    en: "All dispatched live emails (Resend) and simulated offline demo emails sent to @student.usm.my addresses.",
    zh: "查看所有已发送（Resend）或模拟投递至 @student.usm.my 的校园邮件记录。",
  },
  "email.studentTabInApp": { en: "In-App Notifications", zh: "站内通知" },
  "email.studentTabInbox": { en: "Simulated Campus Email Inbox", zh: "模拟校园邮箱" },
  "email.inboxSubtitle": {
    en: "Preview out-of-band due-date, overdue, and idle-stock reminder emails sent to your USM address.",
    zh: "预览发送至您 USM 校内邮箱的到期提醒、逾期警报与闲置通知邮件。",
  },
  "email.offlineBanner": {
    en: "Dual-Mode Delivery: Sends real emails when RESEND_API_KEY is configured; otherwise saves full formatted emails to the simulated outbox for reliable offline demos.",
    zh: "双模式投递：配置 RESEND_API_KEY 时自动发送真实邮件；未配置时自动保存至模拟发件箱，确保离线演示稳定可用。",
  },
  "email.modeLive": { en: "Live Email (Resend)", zh: "真实邮件 (Resend)" },
  "email.modeSim": { en: "Simulated Outbox", zh: "模拟发件箱" },
  "email.statusSent": { en: "Sent", zh: "已发送" },
  "email.statusSim": { en: "Simulated", zh: "已模拟投递" },
  "email.statusFailed": { en: "Failed", zh: "发送失败" },
  "email.colRecipient": { en: "Recipient", zh: "收件人" },
  "email.colSubject": { en: "Subject", zh: "邮件主题" },
  "email.colType": { en: "Type", zh: "类型" },
  "email.colDelivery": { en: "Delivery", zh: "投递模式" },
  "email.colSentAt": { en: "Dispatched At", zh: "发送时间" },
  "email.previewBtn": { en: "Preview", zh: "预览邮件" },
  "email.previewTitle": { en: "Campus Email Preview", zh: "校园邮件详情预览" },
  "email.toLabel": { en: "To:", zh: "收件人：" },
  "email.subjectLabel": { en: "Subject:", zh: "主题：" },
  "email.bodyLabel": { en: "Message Body:", zh: "邮件正文：" },
  "email.emptyAdmin": {
    en: "No reminder emails dispatched yet. Click Run Due-Date Reminder Sweep to dispatch.",
    zh: "暂无邮件记录。点击“运行到期提醒扫描”即可触发。",
  },
  "email.emptyStudent": {
    en: "No reminder emails have been sent to your USM inbox yet.",
    zh: "您的模拟校园邮箱暂未收到提醒邮件。",
  },
  "myLoans.addToCalendar": {
    en: "Add to Calendar (.ics)",
    zh: "添加到日历 (.ics)",
  },

  // Student Academic & Reading Profile
  "profile.title": {
    en: "Academic & Reading Profile",
    zh: "学术与阅读偏好",
  },
  "profile.subtitle": {
    en: "Help our AI recommender match available textbooks and reading picks to your USM school, major, and interests.",
    zh: "完善您的 USM 学院、专业与阅读兴趣，让 AI 推荐引擎为您匹配最合适的在架图书。",
  },
  "profile.schoolLabel": { en: "USM School", zh: "所属 USM 学院" },
  "profile.schoolPlaceholder": { en: "Select your USM school...", zh: "请选择您的学院..." },
  "profile.majorLabel": { en: "Major / Programme", zh: "主修专业" },
  "profile.majorPlaceholder": {
    en: "e.g. Software Engineering, Business Analytics...",
    zh: "例如：软件工程、商业分析...",
  },
  "profile.genresLabel": {
    en: "Preferred Book Categories & Interests",
    zh: "偏好的图书分类与阅读兴趣",
  },
  "profile.genresHint": {
    en: "Select up to 10 tags ({n} / 10 selected)",
    zh: "最多选择 10 个标签（已选 {n} / 10）",
  },
  "profile.bioLabel": {
    en: "Study / Reading Interests (Optional)",
    zh: "学习 / 阅读目标简介（选填）",
  },
  "profile.bioPlaceholder": {
    en: "e.g. Preparing for CAT304 software architecture and sustainability projects...",
    zh: "例如：正在准备软件架构课程或关注可持续发展相关读物...",
  },
  "profile.saveBtn": { en: "Save Profile Preferences", zh: "保存偏好设置" },
  "profile.saving": { en: "Saving...", zh: "保存中..." },
  "profile.savedOk": {
    en: "Profile saved! Your homepage AI recommendations have been refreshed.",
    zh: "偏好已保存！首页 AI 推荐已同步更新。",
  },

  // Dual-Mode AI Book Recommendations
  "ai.sectionTitle": { en: "AI Recommended For You", zh: "AI 为你推荐" },
  "ai.sectionSubtitle": {
    en: "Personalized picks from currently AVAILABLE campus copies based on your USM profile and borrowing history.",
    zh: "基于您的 USM 学院、专业、阅读偏好与历史借阅，从当前可借图书中智能匹配。",
  },
  "ai.guestSubtitle": {
    en: "Featured AVAILABLE textbooks on campus. Sign in with your USM student account for personalized AI picks.",
    zh: "校园精选可借阅图书。使用 USM 学生账户登录即可解锁个性化 AI 推荐。",
  },
  "ai.modeGemini": { en: "Powered by Gemini AI", zh: "由 Gemini AI 驱动" },
  "ai.modeSmart": {
    en: "Smart Content-Based Engine",
    zh: "智能内容推荐引擎",
  },
  "ai.matchBadge": { en: "{n}% Match", zh: "匹配度 {n}%" },
  "ai.refreshBtn": { en: "Refresh Picks", zh: "换一批推荐" },
  "ai.refreshing": { en: "Refreshing...", zh: "刷新中..." },
  "ai.editPrefs": { en: "Edit Preferences", zh: "修改偏好" },
  "ai.viewReserve": { en: "View & Reserve", zh: "查看并预约" },
  "ai.completeProfileTitle": {
    en: "Personalize Your Recommendations",
    zh: "完善资料以解锁精准推荐",
  },
  "ai.completeProfileDesc": {
    en: "Add your USM School, Major, and favorite genres on your Account page so the recommender can tailor picks for you.",
    zh: "前往账户页面填写 USM 学院、专业与阅读兴趣标签，获取更贴合您需求的书单。",
  },
  "ai.completeProfileBtn": { en: "Set Up Profile →", zh: "去完善偏好 →" },
  "ai.guestPromptTitle": {
    en: "Sign in for personalized AI recommendations",
    zh: "登录以解锁个性化 AI 推荐",
  },
  "ai.guestPromptDesc": {
    en: "Sign in with a student account to see books matched to your USM school, major, and credit-tier deposit discount.",
    zh: "使用学生账户登录后，可查看契合您专业方向的推荐书目与专属押金折扣。",
  },
  "ai.highRiskFilterNote": {
    en: "High Risk credit tier: recommendations are automatically filtered to books valued at RM 100.00 or below.",
    zh: "高风险信用等级：推荐书单已自动过滤，仅展示核定价值 ≤ RM 100.00 的可借图书。",
  },
  "ai.noEligible": {
    en: "No eligible AVAILABLE books match your current borrowing tier right now.",
    zh: "当前暂无符合您信用等级的可借阅推荐图书。",
  },
  "ai.depositPreview": { en: "Your Deposit", zh: "您的押金" },
} as const satisfies Record<string, DictEntry>;

export type TranslationKey = keyof typeof TRANSLATIONS;

export function translate(
  key: TranslationKey,
  lang: Lang,
  vars?: Record<string, string | number>
): string {
  let out: string = TRANSLATIONS[key][lang];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
}

export function translateStatus(status: string, lang: Lang): string {
  const entry = STATUS_LABELS[status];
  if (!entry) return status.replaceAll("_", " ");
  return entry[lang];
}

export function translateDepositStatus(status: string, lang: Lang): string {
  return translateStatus(status, lang);
}

export function translateRole(role: string, lang: Lang): string {
  const entry = ROLE_LABELS[role];
  if (!entry) return role;
  return entry[lang];
}

export function translateConditionGrade(grade: string, lang: Lang): string {
  const entry = CONDITION_GRADE_LABELS[grade];
  if (!entry) return grade.replaceAll("_", " ");
  return entry[lang];
}

export function translateCreditTier(tier: string, lang: Lang): string {
  const entry = CREDIT_TIER_LABELS[tier];
  if (!entry) return tier.replaceAll("_", " ");
  return entry[lang];
}

export function translateCategory(category: string, lang: Lang): string {
  const entry = CATEGORY_LABELS[category];
  if (!entry) return category;
  return entry[lang];
}

export function translateUsmSchool(school: string, lang: Lang): string {
  const entry = USM_SCHOOL_LABELS[school];
  if (!entry) return school;
  return entry[lang];
}

export function translateGenre(genre: string, lang: Lang): string {
  const entry = GENRE_LABELS[genre];
  if (!entry) return genre;
  return entry[lang];
}

export function translateNotificationType(type: string, lang: Lang): string {
  const entry = NOTIFICATION_TYPE_LABELS[type];
  if (!entry) return type;
  return entry[lang];
}

export function translateConsentAction(action: string, lang: Lang): string {
  const entry = CONSENT_ACTION_LABELS[action];
  if (!entry) return action;
  return entry[lang];
}

export function translateActionType(actionType: string, lang: Lang): string {
  const entry = ACTION_TYPE_LABELS[actionType];
  if (!entry) return actionType;
  return entry[lang];
}

export function translateEntityType(entityType: string, lang: Lang): string {
  const entry = ENTITY_TYPE_LABELS[entityType];
  if (!entry) return entityType;
  return entry[lang];
}

export function translateEligibilityReason(
  code: string,
  fallbackEn: string,
  lang: Lang
): string {
  if (lang === "en") return fallbackEn;
  const entry = ELIGIBILITY_REASON_LABELS[code];
  return entry ? entry.zh : fallbackEn;
}

export function translateApiError(rawMessage: string, lang: Lang): string {
  if (lang === "en" || !rawMessage) return rawMessage;
  for (const [pattern, zhText] of API_ERROR_PATTERNS_ZH) {
    if (pattern.test(rawMessage)) return zhText;
  }
  return rawMessage;
}
