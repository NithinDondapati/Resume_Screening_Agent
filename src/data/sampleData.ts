import { CandidateResume, JobDescription } from '../types';

export const SAMPLE_JOB_DESCRIPTIONS: JobDescription[] = [
  {
    id: 'jd-1',
    title: 'Senior Software Engineer (Full Stack & AI/RAG)',
    company: 'Apex Cloud Solutions',
    rawText: `Job Title: Senior Software Engineer (Full Stack & AI)
Company: Apex Cloud Solutions
Location: Remote / Hybrid

Job Overview:
We are seeking an experienced Senior Full Stack Software Engineer to lead the development of enterprise cloud applications incorporating AI and Retrieval-Augmented Generation (RAG) capabilities.

Key Responsibilities:
- Design, build, and maintain scalable web applications using TypeScript, React, Node.js, and Express.
- Architect and integrate vector search databases and RAG pipelines using Gemini AI API, Pinecone, or FAISS.
- Develop high-performance RESTful APIs, microservices, and serverless background tasks.
- Collaborate with product managers and UX designers to deliver clean, modern user interfaces.
- Mentor junior engineers, participate in code reviews, and drive DevOps and CI/CD best practices.

Required Skills & Technical Qualifications:
- 5+ years of hands-on software engineering experience using TypeScript, React, and Node.js.
- Strong proficiency in modern JavaScript/TypeScript, Express, REST APIs, and database design (PostgreSQL/MongoDB).
- Direct experience building or integrating AI applications with LLMs (Gemini, OpenAI), Vector Embeddings, and RAG architectures.
- Experience with Docker, CI/CD pipelines (GitHub Actions), and Cloud platforms (AWS, GCP, or Azure).
- Bachelor's degree in Computer Science, Software Engineering, or equivalent practical experience.

Preferred / Bonus Skills:
- Experience with Python, LangChain, or LlamaIndex.
- AWS or Google Cloud Certification.
- Solid understanding of Web Security (OAuth2, JWT, CORS).`
  },
  {
    id: 'jd-2',
    title: 'Lead Data Scientist / Machine Learning Engineer',
    company: 'Neural Dynamics Labs',
    rawText: `Job Title: Lead Data Scientist / Machine Learning Engineer
Company: Neural Dynamics Labs

About the Role:
Neural Dynamics Labs is looking for a Lead Machine Learning Engineer to design state-of-the-art NLP models, embedding pipelines, and generative AI features.

Key Requirements:
- 4+ years of industry experience in Machine Learning, NLP, and Deep Learning.
- Expertise in Python, PyTorch/TensorFlow, scikit-learn, and Hugging Face Transformers.
- Practical experience with Vector Databases (ChromaDB, Milvus, Qdrant), Dense Retrieval, and Semantic Search.
- Master's or Ph.D. in Computer Science, Data Science, Artificial Intelligence, or related quantitative field.
- Strong track record of deploying ML models to cloud environments (Docker, Kubernetes, MLflow).
- Excellent communication skills to explain complex model architectures to non-technical stakeholders.`
  },
  {
    id: 'jd-3',
    title: 'Product Manager - Digital Health',
    company: 'MedTech Innovations',
    rawText: `Job Title: Product Manager - Digital Health Solutions
Company: MedTech Innovations

Overview:
Looking for a customer-focused Product Manager to drive product strategy for our healthcare analytics dashboard.

Requirements:
- 3+ years of Agile product management experience in SaaS or healthcare software.
- Proven track record of defining product roadmaps, user stories, wireframes, and launch metrics.
- Strong analytical skills, SQL proficiency, and experience with Product Analytics tools (Mixpanel, Amplitude).
- Bachelor's degree in Business, Information Systems, or Healthcare Administration.
- Certified Scrum Product Owner (CSPO) or PMP is preferred.`
  }
];

export const SAMPLE_CANDIDATE_RESUMES: CandidateResume[] = [
  {
    id: 'cand-1',
    fileName: 'Alex_Chen_Senior_Engineer_Resume.pdf',
    fileType: 'pdf',
    fileSize: '142 KB',
    candidateName: 'Alex Chen',
    candidateEmail: 'alex.chen@email.com',
    uploadDate: '2026-08-10',
    rawText: `ALEX CHEN
San Francisco, CA | alex.chen@email.com | github.com/alexchen-dev

PROFESSIONAL SUMMARY:
Senior Full Stack Engineer with 6 years of expertise building enterprise web applications, microservices, and AI-powered systems using TypeScript, React, Node.js, and GCP. Proven experience architecting RAG vector search pipelines using Gemini AI API and vector databases.

TECHNICAL SKILLS:
- Languages & Frameworks: TypeScript, JavaScript, React, Node.js, Express, Python, HTML5, CSS3, Tailwind CSS
- AI & RAG: Gemini API, Vector Embeddings, RAG Architectures, Cosine Similarity Search, LangChain
- Cloud & DevOps: Google Cloud Platform (GCP), AWS (EC2, S3), Docker, GitHub Actions, CI/CD
- Databases: PostgreSQL, MongoDB, Redis
- Tools & Practices: REST APIs, GraphQL, Jest, Git, Agile/Scrum

WORK EXPERIENCE:
Senior Software Engineer | CloudScale Systems (2023 - Present)
- Led a team of 4 engineers building a enterprise document search engine using React, Express, and Gemini API with vector search embeddings.
- Reduced search latency by 45% by implementing semantic chunking and caching layer in Redis.
- Developed RESTful APIs handling over 2 million daily requests with 99.9% uptime.
- Conducted code reviews, mentored junior developers, and maintained CI/CD pipelines in Docker and GitHub Actions.

Full Stack Software Engineer | TechPulse Solutions (2020 - 2023)
- Built interactive SaaS dashboards using React, Redux, Node.js, and PostgreSQL.
- Implemented OAuth2 authentication and role-based access control (RBAC).
- Migrated legacy monolithic architecture to containerized microservices on AWS EC2.

EDUCATION:
B.S. in Computer Science | University of California, Berkeley (2016 - 2020)
GPA: 3.8/4.0

PROJECTS:
- AI Resume Parser & Matcher: Developed an open-source tool utilizing Gemini AI for vector retrieval and job description alignment.
- Smart Workspace CLI: Built a developer automation CLI in TypeScript downloaded by over 10,000 developers.

CERTIFICATIONS:
- Google Cloud Certified Professional Cloud Architect
- AWS Certified Developer - Associate`
  },
  {
    id: 'cand-2',
    fileName: 'Sarah_Jenkins_Frontend_Dev.pdf',
    fileType: 'pdf',
    fileSize: '118 KB',
    candidateName: 'Sarah Jenkins',
    candidateEmail: 'sjenkins@email.com',
    uploadDate: '2026-08-10',
    rawText: `SARAH JENKINS
Austin, TX | sjenkins@email.com | linkedin.com/in/sarahjenkins-ui

PROFESSIONAL SUMMARY:
Frontend Developer with 3 years of experience crafting modern, responsive web user interfaces in React, Next.js, and JavaScript. Passionate about UI/UX design, accessibility, and component libraries.

TECHNICAL SKILLS:
- Frontend: React, Next.js, JavaScript (ES6+), HTML5, CSS3, Tailwind CSS, Redux Toolkit
- Tools: Git, Figma, Webpack, Vite, Jest
- Basic Backend: Node.js, REST APIs

WORK EXPERIENCE:
Frontend Web Developer | PixelCraft Studio (2022 - Present)
- Developed 15+ custom React client websites with high responsive standards and WCAG AA accessibility compliance.
- Collaborated with UI designers using Figma to translate mockups into clean, reusable Tailwind CSS React components.
- Improved web performance Lighthouse scores from 65 to 94.

Junior Web Developer | Innovate Marketing (2021 - 2022)
- Built responsive marketing landing pages using HTML, CSS, and vanilla JavaScript.
- Managed WordPress sites and handled basic SEO optimizations.

EDUCATION:
B.A. in Digital Media & Web Design | University of Texas at Austin (2017 - 2021)

PROJECTS:
- E-Commerce UI Kit: Open-source component library built in React & Tailwind CSS.
- Personal Design Portfolio: Built with React and Framer Motion.`
  },
  {
    id: 'cand-3',
    fileName: 'David_Kovacs_Data_Engineer.pdf',
    fileType: 'pdf',
    fileSize: '130 KB',
    candidateName: 'David Kovacs',
    candidateEmail: 'dkovacs@email.com',
    uploadDate: '2026-08-10',
    rawText: `DAVID KOVACS
Seattle, WA | dkovacs@email.com

PROFESSIONAL SUMMARY:
Data Engineer and Python Developer with 4 years of experience specializing in ETL pipelines, data warehousing, and basic Machine Learning infrastructure.

SKILLS:
- Programming: Python, SQL, Bash
- Data Infrastructure: Apache Spark, Airflow, PostgreSQL, Snowflake
- AI / ML Basics: Scikit-learn, Pandas, NumPy, OpenAI API integrations
- DevOps: Docker, Linux, AWS S3

WORK EXPERIENCE:
Data Engineer | DataStream Tech (2022 - Present)
- Designed and maintained automated Python ETL data pipelines processing 500GB daily.
- Optimized PostgreSQL database query execution times by 35%.
- Integrated basic LLM text categorization pipelines using Python and OpenAI API.

Backend Developer | ByteLogic (2020 - 2022)
- Built Python Django REST APIs for inventory management tools.
- Maintained Docker containers and AWS deployment scripts.

EDUCATION:
B.S. in Information Systems | University of Washington (2016 - 2020)

CERTIFICATIONS:
- AWS Certified Solutions Architect - Associate`
  }
];
