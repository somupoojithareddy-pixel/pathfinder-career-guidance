// ============================================================
// QUIZ CONFIG & SHARED UTILITIES
// ============================================================
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const INTEREST_LABEL = {
  tech: "Technology", math: "Maths & Logic", biology: "Biology", chemistry: "Chemistry",
  finance: "Finance", law: "Law", design: "Design", writing: "Writing",
  research: "Research", service: "Public Service", sports: "Sports", business: "Business",
  gaming: "Gaming", art: "Fine Arts", governance: "Governance", environment: "Environment"
};

const STAGE_LABELS = {
  "10th": "After 10th",
  "12th": "After 12th",
  btech_during: "During B.Tech",
  btech_after: "After B.Tech"
};

const BUDGET_LABELS = {
  very_low: "< ₹50K",
  low: "₹50K–1L",
  moderate: "₹1–3L",
  high: "₹3–8L",
  very_high: "> ₹8L"
};

const STATES_LIST = [
  "Andhra Pradesh", "Telangana", "Karnataka", "Maharashtra", "Tamil Nadu",
  "Delhi", "Uttar Pradesh", "Rajasthan", "Gujarat", "West Bengal",
  "Kerala", "Madhya Pradesh", "Bihar", "Punjab", "Haryana"
];

const mk = (q, o) => ({ q, o });
const QB = {
  tech: [
    mk("What would you build on a free weekend?", [["A mobile app or website", "coding,tech"], ["A small robot or gadget", "electronics,automation,tech"], ["A tool to protect data from hackers", "security,tech"]]),
    mk("Which problem excites you most?", [["Making software faster and smarter", "coding,research"], ["Predicting things from data", "math,research,tech"], ["Connecting devices to the internet", "electronics,automation"]])
  ],
  math: [
    mk("Favourite kind of math puzzle?", [["Pure logic and proofs", "math,research"], ["Patterns in money and data", "numbers,finance,math"], ["Math used to build real things", "physics,math,design"]]),
    mk("Where would you use math?", [["Algorithms and AI", "math,tech,coding"], ["Stock markets and accounting", "finance,numbers"], ["Science research", "research,physics"]])
  ],
  biology: [
    mk("What fascinates you most?", [["How the human body works", "medicine,biology,health"], ["DNA and genetics", "genetics,biology,research"], ["How medicines act", "chemistry,medicine,biology"]]),
    mk("Your ideal workplace?", [["A hospital with patients", "medicine,service,health"], ["A research lab", "research,biology"], ["A sports or rehab clinic", "sports,health,biology"]])
  ],
  chemistry: [
    mk("Which excites you more?", [["Mixing compounds in a lab", "chemistry,research"], ["Big industrial plants and refineries", "industry,chemistry"], ["Designing new drugs", "chemistry,medicine,biology"]]),
    mk("Preferred work style?", [["Experiments and discoveries", "research,chemistry"], ["Optimising processes at scale", "industry,manufacturing"], ["Quality checks and safety", "chemistry,practical"]])
  ],
  finance: [
    mk("Which money topic do you enjoy?", [["Auditing, tax and accounts", "finance,numbers,law"], ["Stocks, deals and valuation", "finance,strategy"], ["Banking and steady careers", "finance,stability"]]),
    mk("Dream role?", [["CA or CFO", "finance,numbers"], ["Investment banker", "finance,strategy,leadership"], ["Bank or government finance officer", "stability,finance,governance"]])
  ],
  law: [
    mk("In a debate you...", [["Love arguing a case", "debate,law,justice"], ["Prefer researching rules and policy", "law,governance"], ["Like fixing company compliance", "law,finance,governance"]]),
    mk("Which appeals most?", [["Courtroom advocacy", "law,debate,justice"], ["Corporate legal work", "law,business,finance"], ["Becoming a judge or civil servant", "justice,governance,service"]])
  ],
  design: [
    mk("What do you enjoy designing?", [["Apps and websites", "design,tech,art"], ["Products, buildings and spaces", "design,environment,infrastructure"], ["Clothes and fashion", "design,fashion,art"]]),
    mk("You would rather...", [["Sketch and draw ideas", "art,design,creativity"], ["Prototype on a computer", "design,tech"], ["Build with hands and materials", "design,manufacturing,practical"]])
  ],
  writing: [
    mk("You like to...", [["Report news and stories", "writing,communication,current_affairs"], ["Write ads and social content", "writing,marketing,creativity"], ["Teach and explain things", "education,communication,helping"]]),
    mk("Dream byline?", [["News journalist", "communication,current_affairs"], ["Brand strategist", "marketing,creativity"], ["Professor or author", "education,research,writing"]])
  ],
  research: [
    mk("Which research would you love?", [["Space, physics and labs", "research,physics,science"], ["AI and data", "research,tech,math"], ["Life sciences and medicine", "research,biology,genetics"]]),
    mk("Long-term research feels...", [["Great - I love slow, deep discovery", "research,science"], ["OK if it has real-world results", "research,industry"], ["Best when I can teach it too", "education,research"]])
  ],
  service: [
    mk("How do you want to help people?", [["Heal them", "service,medicine,health"], ["Run public systems", "service,governance,leadership"], ["Teach and mentor", "helping,education,service"]]),
    mk("Which role feels right?", [["White coat", "medicine,service"], ["Defence uniform", "service,nation,fitness"], ["Government officer", "governance,stability,service"]])
  ],
  sports: [
    mk("In sports you like...", [["Staying fit and training others", "sports,fitness,health"], ["Helping injured athletes recover", "sports,health,biology"], ["Serving in the armed forces", "fitness,nation,service"]]),
    mk("Career vibe?", [["Physical and active", "fitness,sports"], ["Clinical and caring", "health,biology"], ["Disciplined and structured", "nation,service"]])
  ],
  business: [
    mk("You would rather...", [["Start my own venture", "business,innovation,risk"], ["Manage large teams", "management,leadership,business"], ["Market and sell products", "marketing,business"]]),
    mk("Risk appetite?", [["High risk, high reward", "risk,innovation"], ["Balanced", "business,management"], ["Stable growth", "stability,management"]])
  ],
  gaming: [
    mk("In games you love...", [["Building mechanics and code", "gaming,tech,coding"], ["Art, characters and animation", "gaming,art,film"], ["Story and level design", "gaming,design,creativity"]]),
    mk("You would want to make...", [["A mobile or PC game", "gaming,technology"], ["An animated film", "film,art,technology"], ["A VR experience", "gaming,tech,design"]])
  ],
  art: [
    mk("Which art do you enjoy?", [["Illustration and digital art", "art,creativity,design"], ["Film and animation", "art,film,technology"], ["Fashion and textiles", "art,fashion,design"]]),
    mk("You would want to...", [["Work with brands and ads", "art,creativity,marketing"], ["Make films and VFX", "film,art"], ["Run my own studio", "art,business,creativity"]])
  ],
  governance: [
    mk("What interests you?", [["Making policy decisions", "governance,leadership"], ["Justice and law", "law,justice,governance"], ["Stable public service", "governance,stability,service"]]),
    mk("You see yourself as...", [["A district collector", "governance,leadership,service"], ["A banker in a public bank", "stability,finance"], ["A state government officer", "governance,stability"]])
  ],
  environment: [
    mk("What matters to you?", [["Sustainable buildings", "environment,design,infrastructure"], ["Clean energy and industry", "environment,industry,research"], ["Wildlife and ecology", "environment,biology,research"]]),
    mk("You would rather...", [["Work outdoors on sites", "infrastructure,environment,practical"], ["Research in labs", "research,environment"], ["Shape environmental policy", "environment,governance"]])
  ]
};

function getStepsBase(stage) {
  const commonPersonal = {
    id: "personal", title: "Tell Us About Yourself", subtitle: "Basic information to personalise your suggestions.",
    fields: [
      { type: "text", name: "name", label: "Your Name", placeholder: "e.g. Ravi Kumar", required: true },
      { type: "select", name: "location", label: "Preferred Location / State", required: true, options: [...STATES_LIST, "Any (Pan-India)", "Abroad"] },
      {
        type: "select", name: "budget", label: "Annual Education Budget", required: true,
        options: [
          { value: "very_low", label: "Below ₹50,000/year" },
          { value: "low", label: "₹50K – ₹1 Lakh/year" },
          { value: "moderate", label: "₹1 – ₹3 Lakhs/year" },
          { value: "high", label: "₹3 – ₹8 Lakhs/year" },
          { value: "very_high", label: "Above ₹8 Lakhs/year" }
        ]
      },
      {
        type: "radio", name: "hardwork", label: "Hardwork / Dedication Level", required: true,
        options: [
          { value: "low", label: "😌 Low – Manageable study load" },
          { value: "medium", label: "💪 Medium – I work hard when needed" },
          { value: "high", label: "🔥 High – 100% commitment" }
        ]
      }
    ]
  };
  const commonInterests = {
    id: "interests", title: "Interests & Passions", subtitle: "This helps us understand what excites you most.",
    fields: [
      {
        type: "checkbox", name: "interest", label: "Primary Interests (select up to 3)", required: true,
        options: [
          { value: "tech", label: "💻 Technology & Computers" }, { value: "math", label: "📐 Mathematics & Logic" },
          { value: "biology", label: "🧬 Biology & Life Sciences" }, { value: "chemistry", label: "⚗️ Chemistry & Lab Work" },
          { value: "finance", label: "💰 Finance & Business" }, { value: "law", label: "⚖️ Law & Justice" },
          { value: "design", label: "🎨 Design & Creativity" }, { value: "writing", label: "✍️ Writing & Communication" },
          { value: "research", label: "🔬 Research & Science" }, { value: "service", label: "🤝 Public Service & Helping" },
          { value: "sports", label: "🏆 Sports & Fitness" }, { value: "business", label: "📈 Business & Entrepreneurship" },
          { value: "gaming", label: "🎮 Gaming & Animation" }, { value: "art", label: "🖌️ Fine Arts & Illustration" },
          { value: "governance", label: "🏛️ Governance & Policy" }, { value: "environment", label: "🌱 Environment & Nature" }
        ]
      },
      { type: "text", name: "hobby", label: "Your Main Hobby", placeholder: "e.g. Playing chess, sketching, coding apps…" },
      { type: "text", name: "dreamGoal", label: "Your Dream Goal / Career Dream", placeholder: "e.g. I want to work at NASA, become a doctor…" }
    ]
  };
  if (stage === "10th") return [
    {
      id: "marks10", title: "Your 10th Results", subtitle: "Enter your recent 10th class performance.",
      fields: [
        { type: "slider", name: "marks10", label: "Overall 10th Percentage (%)", min: 30, max: 100, default: 75 },
        { type: "slider", name: "mathMarks", label: "Mathematics Score (%)", min: 30, max: 100, default: 70 },
        { type: "slider", name: "scienceMarks", label: "Science Score (%)", min: 30, max: 100, default: 70 },
        { type: "select", name: "board", label: "Board of Study", options: ["CBSE", "ICSE", "AP Board (BSEAP)", "Telangana Board", "Maharashtra Board", "Karnataka Board", "Tamil Nadu Board", "Other State Board"] }
      ]
    },
    commonInterests, commonPersonal
  ];
  if (stage === "12th") return [
    {
      id: "stream", title: "Your 12th Stream & Marks", subtitle: "Tell us your stream and performance in 12th.",
      fields: [
        {
          type: "radio", name: "stream", label: "Your 12th Stream", required: true,
          options: [
            { value: "MPC", label: "⚗️ MPC – Maths, Physics, Chemistry" }, { value: "BiPC", label: "🧬 BiPC – Biology, Physics, Chemistry" },
            { value: "MEC", label: "📊 MEC – Maths, Economics, Commerce" }, { value: "HEC", label: "📚 HEC – History, Economics, Civics" },
            { value: "Commerce", label: "💼 Commerce with Maths" }, { value: "Arts", label: "🎨 Arts / Humanities" },
            { value: "CEC", label: "📈 CEC – Commerce, Economics, Civics" }
          ]
        },
        { type: "slider", name: "marks12", label: "Overall 12th Percentage (%)", min: 30, max: 100, default: 75 },
        { type: "select", name: "entranceExam", label: "Entrance Exams Targeting", options: ["None yet", "JEE Main", "JEE Advanced", "NEET UG", "BITSAT", "VITEEE", "MHT CET", "KCET", "EAMCET (AP)", "EAMCET (TS)", "CLAT", "NID DAT", "NIFT Entrance", "CUET", "Other"] },
        { type: "slider", name: "entranceRank", label: "Entrance Exam Rank (0 = not appeared)", min: 0, max: 200000, default: 0 }
      ]
    },
    commonInterests, commonPersonal
  ];
  if (stage === "btech_during") return [
    {
      id: "btech_info", title: "Your B.Tech Details", subtitle: "Tell us about your current studies.",
      fields: [
        { type: "select", name: "stream", label: "B.Tech Branch", required: true, options: ["CSE", "ECE", "EEE", "Mechanical", "Civil", "Chemical", "IT", "Biotechnology", "Aerospace", "Other"] },
        { type: "select", name: "year", label: "Current Year", options: ["1st Year", "2nd Year", "3rd Year", "4th Year"] },
        { type: "slider", name: "cgpa", label: "Current CGPA (out of 10)", min: 4, max: 10, default: 7, step: 0.1 },
        {
          type: "checkbox", name: "skills", label: "Skills You Already Have",
          options: [
            { value: "python", label: "🐍 Python" }, { value: "java", label: "☕ Java" }, { value: "cpp", label: "⚡ C/C++" },
            { value: "web", label: "🌐 Web Dev" }, { value: "ml", label: "🤖 Machine Learning" }, { value: "data", label: "📊 Data Analysis" },
            { value: "cloud", label: "☁️ Cloud (AWS/Azure)" }, { value: "design", label: "🎨 UI/UX Design" }, { value: "none", label: "❌ None yet" }
          ]
        }
      ]
    },
    commonInterests,
    {
      id: "goals_btech", title: "Your Goals After B.Tech", subtitle: "What are you planning for after graduation?",
      fields: [
        {
          type: "radio", name: "preference", label: "Post B.Tech Goal", required: true,
          options: [
            { value: "job", label: "💼 Get a Job / Campus Placement" }, { value: "higher_studies", label: "🎓 Higher Studies (M.Tech / MBA / MS)" },
            { value: "startup", label: "🚀 Start My Own Company" }, { value: "government", label: "🏛️ Government Job / Civil Services" },
            { value: "undecided", label: "🤔 Not Sure Yet" }
          ]
        },
        {
          type: "checkbox", name: "targetExams", label: "Target Exams (if applicable)",
          options: [
            { value: "gate", label: "🎓 GATE" }, { value: "gre", label: "🌍 GRE (MS Abroad)" }, { value: "cat", label: "💼 CAT (MBA)" },
            { value: "upsc", label: "🏛️ UPSC" }, { value: "placement", label: "🏢 Campus Placement" }, { value: "none", label: "❌ None planned" }
          ]
        }
      ]
    },
    commonPersonal
  ];
  if (stage === "btech_after") return [
    {
      id: "btech_grad", title: "Your B.Tech Graduation Details", subtitle: "Tell us about your engineering background.",
      fields: [
        { type: "select", name: "stream", label: "B.Tech Branch", options: ["CSE", "ECE", "EEE", "Mechanical", "Civil", "Chemical", "IT", "Biotechnology", "Aerospace", "Other"] },
        { type: "slider", name: "cgpa", label: "Final CGPA (out of 10)", min: 4, max: 10, default: 7.5, step: 0.1 },
        { type: "text", name: "workExp", label: "Work Experience (if any)", placeholder: "e.g. 2 years at TCS as Software Developer…" },
        {
          type: "radio", name: "preference", label: "What Do You Want Now?", required: true,
          options: [
            { value: "job", label: "💼 Find a Good Job / Better Job" }, { value: "higher_studies", label: "🎓 Higher Studies (M.Tech/MBA/MS Abroad)" },
            { value: "startup", label: "🚀 Start a Business" }, { value: "government", label: "🏛️ Government Job / GATE / UPSC" },
            { value: "research", label: "🔬 Research / Ph.D" }
          ]
        },
        { type: "select", name: "entranceExam", label: "Exam Appeared / Planning", options: ["None", "GATE", "GRE", "CAT", "GMAT", "UPSC CSE", "TOEFL/IELTS", "Multiple exams"] }
      ]
    },
    commonInterests, commonPersonal
  ];
  return [commonPersonal, commonInterests];
}
