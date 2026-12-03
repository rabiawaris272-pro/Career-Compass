import { BlogArticle } from '../types';

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'ai-vs-software-roadmap-2026',
    title: 'How to Transition from University Coding to Production AI Engineering',
    category: 'Tech Careers',
    author: 'Ayesha Siddiqui',
    authorRole: 'Lead Curriculum Advisor',
    publishedAt: 'May 14, 2026',
    readTime: '6 min read',
    excerpt:
      'Bridge the gap between classroom Python scripts and real-world LLM pipelines, PyTorch training loops, and evaluation harnesses.',
    imageUrl: '/src/assets/images/blog_tech_roadmap_1796283428884.jpg',
    imageAlt: 'Bright workspace with blue notebook and tablet displaying software architecture diagrams',
    relatedCareerId: 'ai-engineer',
    sections: [
      {
        heading: 'Why standard tutorials leave a gap',
        paragraphs: [
          'Most university students learn syntax and toy datasets in isolation. Hiring teams, however, evaluate whether you can clean real data, reason about failure modes, and wrap a model inside a reliable API.',
          'Instead of collecting dozens of half-finished certificates, focus on three foundational pillars: strong Python software habits, linear algebra intuition, and end-to-end project deployment.',
        ],
      },
      {
        heading: 'A practical 8-week learning sequence',
        paragraphs: [
          'Start with core Python data structures and Git before diving into neural networks. Once you understand gradient descent visually, build two small projects using PyTorch and Hugging Face.',
        ],
        bullets: [
          'Weeks 1–2: Python fluency, virtual environments, and NumPy vectorization.',
          'Weeks 3–4: Linear algebra intuition and classical ML evaluation metrics.',
          'Weeks 5–6: PyTorch training loops and custom dataset loaders.',
          'Weeks 7–8: Retrieval-augmented generation (RAG) + prompt evaluation tests.',
        ],
      },
    ],
  },
  {
    id: 'ux-portfolio-three-case-studies',
    title: 'What Hiring Managers Actually Read in a Junior UX Design Portfolio',
    category: 'Design & Marketing',
    author: 'Zainab Tariq',
    authorRole: 'Senior Product Design Mentor',
    publishedAt: 'May 09, 2026',
    readTime: '5 min read',
    excerpt:
      'Skip generic Dribbble mockups. Learn how to structure three concise case studies around user research, trade-offs, and measurable clarity.',
    imageUrl: '/src/assets/images/blog_design_portfolio_1796283427692.jpg',
    imageAlt: 'White design desk with royal blue color swatch cards and wireframe sketches',
    relatedCareerId: 'ux-designer',
    sections: [
      {
        heading: 'Lead with the problem, not the final screens',
        paragraphs: [
          'Design reviewers spend under ninety seconds scanning a portfolio before deciding whether to read further. A strong case study starts with a plain-English problem statement, user constraints, and what success looked like.',
        ],
      },
      {
        heading: 'Document your trade-offs clearly',
        paragraphs: [
          'Show two rough wireframes you rejected and explain why usability testing pushed you toward your final layout. That single paragraph proves product thinking far better than glowing gradient mockups.',
        ],
        bullets: [
          'Include 3–5 real user interview quotes or usability observations.',
          'Show before-and-after iterations with clear captions.',
          'Close with concrete metrics or lessons learned.',
        ],
      },
    ],
  },
  {
    id: 'skill-gap-audits-before-applying',
    title: 'The 30-Minute Skill Gap Audit Before Sending Your Next Job Application',
    category: 'Skill Strategy',
    author: 'Hamza Raza',
    authorRole: 'Career Strategy Coach',
    publishedAt: 'April 28, 2026',
    readTime: '4 min read',
    excerpt:
      'Stop applying blindly to 100 listings. Map your current skills against target role requirements to focus your study hours where they count.',
    relatedCareerId: 'web-developer',
    sections: [
      {
        heading: 'Turn job descriptions into a checklist',
        paragraphs: [
          'Pick five real job postings for your target role. Highlight the skills that appear in at least four of them — those are your non-negotiables. Anything mentioned once is a bonus.',
        ],
      },
      {
        heading: 'Pair documentation with focused video lectures',
        paragraphs: [
          'Reading official docs builds precision, while structured YouTube lectures build mental models quickly. Combine both for every missing skill on your roadmap so you retain concepts and apply them immediately.',
        ],
      },
    ],
  },
  {
    id: 'technical-and-non-tech-interviews',
    title: 'How to Explain Non-Tech Transferable Skills in Tech-Adjacent Roles',
    category: 'Interview Prep',
    author: 'Nadia Mahmood',
    authorRole: 'People Operations Lead',
    publishedAt: 'April 19, 2026',
    readTime: '5 min read',
    excerpt:
      'Moving into Project Management, Digital Marketing, or Sales Development? Frame university clubs, freelance gigs, and internships using outcome metrics.',
    relatedCareerId: 'project-manager',
    sections: [
      {
        heading: 'Use the Context, Action, Result structure',
        paragraphs: [
          'Whether you coordinated a campus event or managed a small local brand’s Instagram page, hiring managers want proof of ownership, timelines, and measurable improvement.',
        ],
        bullets: [
          'Replace vague duties ("helped with marketing") with concrete outcomes ("grew newsletter signups by 34% in 6 weeks").',
          'Prepare two stories about resolving stakeholder disagreement or missed deadlines.',
        ],
      },
    ],
  },
  {
    id: 'cybersecurity-home-lab-guide',
    title: 'Building a Zero-Cost Cybersecurity Home Lab on Your Existing Laptop',
    category: 'Tech Careers',
    author: 'Bilal Qureshi',
    authorRole: 'Security Architect & Contributor',
    publishedAt: 'April 11, 2026',
    readTime: '7 min read',
    excerpt:
      'Practice Linux hardening, packet capture with Wireshark, and OWASP vulnerability remediation without paying for cloud servers.',
    relatedCareerId: 'cybersecurity-analyst',
    sections: [
      {
        heading: 'Start with networking and Linux fundamentals',
        paragraphs: [
          'Before touching exploitation tools, make sure you can trace a DNS lookup, inspect HTTP headers, and read Linux auth logs. Employers value defenders who understand how systems operate normally.',
        ],
      },
    ],
  },
  {
    id: 'data-analyst-portfolio-sql',
    title: 'Why SQL + Clean Visual Storytelling Beats Flashy Dashboards',
    category: 'Skill Strategy',
    author: 'Sana Farooq',
    authorRole: 'Senior Data Scientist',
    publishedAt: 'March 30, 2026',
    readTime: '5 min read',
    excerpt:
      'Learn how to turn public datasets into crisp executive memos powered by clean SQL queries and purposeful charts.',
    relatedCareerId: 'data-scientist',
    sections: [
      {
        heading: 'Answer a real business question first',
        paragraphs: [
          'A great data project starts with a specific question — such as identifying why customer churn spikes in month three — and walks the reader cleanly from SQL query logic to an actionable recommendation.',
        ],
      },
    ],
  },
];
