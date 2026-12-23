import { GradeBand, PracticeItem } from "@/types/lms";

export interface SeedModuleBlueprint {
  orderIndex: number;
  title: string;
  summary: string;
  estimatedMinutes: number;
  learningObjectives: string[];
  realLifeExamples: Record<GradeBand, string>;
  practicalActivities: Record<GradeBand, string>;
  studyNotes: Record<GradeBand, string>;
  practiceQuestions: PracticeItem[];
  lessons: Array<{
    orderIndex: number;
    title: string;
    durationMinutes: number;
    videoUrl: string;
    attachmentName: string;
    content6_8: string;
    content9_10: string;
    content11_12: string;
  }>;
}

export const CDS_MODULES_BLUEPRINT: SeedModuleBlueprint[] = [
  {
    orderIndex: 1,
    title: "Self-Introduction",
    summary: "Craft clear, confident, and context-appropriate introductions for classrooms, competitions, and interviews.",
    estimatedMinutes: 40,
    learningObjectives: [
      "Structure a memorable 30-second to 60-second introduction using Present-Past-Future framing.",
      "Adapt tone, posture, and vocabulary for peers, teachers, and formal evaluators.",
      "Highlight genuine strengths and curiosity without memorizing robotic scripts."
    ],
    realLifeExamples: {
      "6-8": "Riya joins a new science club and introduces herself by sharing her name, grade, her curiosity about solar energy, and one mini-project she built at home.",
      "9-10": "Arjun introduces himself to an inter-school robotics jury by linking his coding hobby, a recent school prototype, and his goal to learn embedded systems.",
      "11-12": "Meera delivers a crisp 45-second personal pitch at a university career fair connecting her commerce coursework, volunteer finance role, and analytical aspirations."
    },
    practicalActivities: {
      "6-8": "Write a 4-sentence 'Who I Am' card (Name, Class, Favorite Subject/Hobby, One Goal) and practice delivering it aloud with steady eye contact.",
      "9-10": "Record or rehearse a 45-second Present-Past-Future introduction tailored to a school council or club interview.",
      "11-12": "Draft two versions of an elevator pitch: one for a scholarship panel and one for an internship mentor, highlighting measurable outcomes."
    },
    studyNotes: {
      "6-8": "Key Formula: Greeting + Name & Class + What You Enjoy Learning + One Friendly Closing. Smile naturally and speak at a calm pace.",
      "9-10": "Use the PPF Framework: Present (current focus & strengths), Past (relevant projects or teamwork), Future (what you hope to contribute next).",
      "11-12": "Executive Introduction Standard: Context-driven opening, quantified evidence of initiative, domain alignment, and an engaging bridge question."
    },
    practiceQuestions: [
      {
        prompt: "What are the three parts of the PPF self-introduction framework?",
        hint: "Think about time order.",
        sampleAnswer: "Present (who you are now), Past (key experiences), and Future (your goals)."
      },
      {
        prompt: "Why should a formal introduction avoid reciting personal family details?",
        hint: "Consider relevance and student privacy.",
        sampleAnswer: "Formal introductions should focus on learning interests, strengths, and relevance to the audience while keeping personal details private."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "First Impressions & Body Language",
        durationMinutes: 18,
        videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0",
        attachmentName: "Module-01-Self-Introduction-Guide.txt",
        content6_8: "A great self-introduction begins before you even say a word! Standing upright, offering a warm smile, and keeping your hands relaxed help listeners feel welcome.\n\nWhen introducing yourself in class or a club:\n1. Start with a polite greeting ('Good morning, everyone').\n2. State your full name clearly without rushing.\n3. Share one genuine interest or hobby.\n4. End with a positive remark about why you are excited to participate.",
        content9_10: "Non-verbal communication accounts for a large share of initial trust in academic and team settings. Open posture, steady eye contact across the room, and vocal clarity signal readiness.\n\nAvoid filler words ('um', 'like') by pausing silently for half a second between ideas. Tailor your introduction length to the setting: 20 seconds for classroom roll-call, 45 seconds for club or competition panels.",
        content11_12: "In college admissions interviews, hackathons, and career mentoring sessions, your self-introduction sets the agenda for the entire conversation. Align your opening with the listener's context.\n\nPair confident posture with vocal variety—emphasize action verbs and measurable achievements rather than generic adjectives like 'hardworking'."
      },
      {
        orderIndex: 2,
        title: "The Present–Past–Future Introduction Blueprint",
        durationMinutes: 22,
        videoUrl: "",
        attachmentName: "PPF-Worksheet.txt",
        content6_8: "Use the simple 3-step story builder:\n- NOW: 'Hi, I am Kabir from Class 7-B, and I love solving math puzzles.'\n- BEFORE: 'Last term, I helped organize our class quiz board.'\n- NEXT: 'I hope to learn how to present ideas clearly this year.'",
        content9_10: "The Present–Past–Future (PPF) method prevents rambling:\n- Present: Your current academic focus and signature strength.\n- Past: A concrete project, leadership role, or competition milestone.\n- Future: What you aim to explore or contribute in this specific room.",
        content11_12: "Elevate the PPF structure into a strategic narrative:\n- Present: Domain positioning (e.g., 'I am a Class 12 STEM student focused on sustainable engineering').\n- Past: Evidence-backed impact ('Led a 4-member team that cut school lab paper waste by 30%').\n- Future: Forward value proposition ('Looking to apply analytical thinking to real-world product design')."
      }
    ]
  },
  {
    orderIndex: 2,
    title: "Communication Skills",
    summary: "Master active listening, empathetic speaking, structured writing, and respectful digital etiquette.",
    estimatedMinutes: 45,
    learningObjectives: [
      "Practice the 7 Cs of effective communication: Clear, Concise, Concrete, Correct, Coherent, Complete, Courteous.",
      "Demonstrate active listening using paraphrasing and clarifying questions.",
      "Write polite, structured emails and academic messages to teachers and peers."
    ],
    realLifeExamples: {
      "6-8": "Ananya misunderstands a homework deadline until she asks a polite clarifying question and repeats the instruction back in her own words.",
      "9-10": "Vikram writes a concise, well-formatted email to his science teacher requesting lab guidance instead of sending an incomplete one-line chat.",
      "11-12": "Neha resolves a scheduling conflict in her school editorial committee by listening without interrupting and proposing a written compromise."
    },
    practicalActivities: {
      "6-8": "Partner Listening Exercise: Listen to a classmate describe their weekend for 60 seconds without interrupting, then summarize 3 key facts.",
      "9-10": "Rewrite a vague message ('sir send notes fast') into a courteous, complete academic email with subject line and sign-off.",
      "11-12": "Analyze a tense group chat scenario and draft a de-escalating, solution-oriented response using non-violent communication."
    },
    studyNotes: {
      "6-8": "Listening is half of communication! Look at the speaker, nod to show attention, and wait until they finish before replying.",
      "9-10": "Apply the 7 Cs checklist before hitting Send. Clear subject lines and bullet points save everyone time.",
      "11-12": "Distinguish between passive, aggressive, and assertive communication. Assertive speakers state facts and needs respectfully."
    },
    practiceQuestions: [
      {
        prompt: "List any four of the 7 Cs of communication.",
        hint: "Starts with C: Clear, Concise...",
        sampleAnswer: "Clear, Concise, Concrete, Correct, Coherent, Complete, and Courteous."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Active Listening & The 7 Cs",
        durationMinutes: 20,
        videoUrl: "",
        attachmentName: "7-Cs-Checklist.txt",
        content6_8: "Good communicators are great listeners first. Active listening means giving full attention—putting away distractions, looking at the speaker, and checking that you understood properly.\n\nRemember the 3 starter Cs: Be Clear (say what you mean), Be Complete (include dates/times), and Be Courteous (say please and thank you).",
        content9_10: "Communication fails when messages are ambiguous or rushed. The 7 Cs framework—Clear, Concise, Concrete, Correct, Coherent, Complete, Courteous—ensures your message lands accurately in both spoken and written contexts.",
        content11_12: "Professional communication balances precision with empathy. Active listening involves reflective paraphrasing ('So if I understand correctly, the priority is...') and reading non-verbal cues before framing your response."
      },
      {
        orderIndex: 2,
        title: "Academic Email & Digital Etiquette",
        durationMinutes: 25,
        videoUrl: "",
        attachmentName: "Email-Etiquette-Templates.txt",
        content6_8: "When messaging teachers or classmates online, always include a polite greeting ('Dear Ma'am/Sir'), explain your question in 2-3 clear sentences, and sign with your name, class, and section.",
        content9_10: "Every academic email needs: (1) Specific Subject Line, (2) Salutation, (3) Purpose in the first sentence, (4) Supporting details/bullets, (5) Polite sign-off with Class & Roll/ID.",
        content11_12: "Digital footprints last. Practice professional netiquette across emails, discussion boards, and virtual meetings: verify tone, avoid all-caps, respect response windows, and proofread attachments before sending."
      }
    ]
  },
  {
    orderIndex: 3,
    title: "Public Speaking",
    summary: "Overcome stage anxiety, structure persuasive speeches, and engage audiences with voice modulation.",
    estimatedMinutes: 45,
    learningObjectives: [
      "Manage stage nervousness with breathing and grounding techniques.",
      "Structure a speech using Hook, Core Message (3 Points), and Memorable Takeaway.",
      "Use pauses, pace variation, and vocal projection effectively."
    ],
    realLifeExamples: {
      "6-8": "Dev takes two slow breaths before his morning assembly story and opens with an intriguing question that makes the whole hall lean in.",
      "9-10": "Sanya uses vocal pauses and storytelling to deliver a winning 3-minute speech on clean water conservation.",
      "11-12": "Rohan presents a TED-style talk at his school symposium, pairing data visuals with a relatable personal anecdote."
    },
    practicalActivities: {
      "6-8": "Deliver a 1-minute talk on 'My Favorite Invention' starting with a question or surprising fact.",
      "9-10": "Record a 2-minute speech focusing on deliberate 2-second pauses after key sentences.",
      "11-12": "Draft and deliver a 3-minute persuasive speech using ethos, pathos, and logos."
    },
    studyNotes: {
      "6-8": "Feeling butterflies is normal! Turn nervous energy into excitement by smiling and speaking slowly.",
      "9-10": "Rule of Three: Audiences remember speeches grouped into three clear points far better than long lists.",
      "11-12": "Combine Aristotelian appeals—Credibility (Ethos), Emotion (Pathos), and Evidence (Logos)—with purposeful stage movement."
    },
    practiceQuestions: [
      {
        prompt: "Why are deliberate pauses effective during a speech?",
        hint: "Think about both the speaker and the listener.",
        sampleAnswer: "Pauses give the audience time to absorb key ideas, replace filler words, and let the speaker breathe calmly."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Conquering Stage Fright & Vocal Control",
        durationMinutes: 22,
        videoUrl: "",
        attachmentName: "Stage-Confidence-Drills.txt",
        content6_8: "Almost every speaker feels nervous before stepping onto a stage. Deep belly breathing (inhale 4 seconds, hold 2, exhale 4) calms your heartbeat. Speak to one friendly face at a time!",
        content9_10: "Reframe stage anxiety as physiological readiness. Control three vocal levers: Volume (project to the back row), Pace (slow down on key takeaways), and Pitch (avoid monotone delivery).",
        content11_12: "Master audience connection through deliberate pacing, strategic silence, and physical anchoring. Avoid pacing aimlessly; plant your feet when delivering your core thesis."
      },
      {
        orderIndex: 2,
        title: "Speech Architecture: Hook, Body, Call to Action",
        durationMinutes: 23,
        videoUrl: "",
        attachmentName: "Speech-Outline-Template.txt",
        content6_8: "Never start with 'Today my topic is...'. Instead, open with a short story, fun fact, or question. Share 2-3 clear ideas in the middle, and finish with a strong closing line.",
        content9_10: "Structure every speech as: 15% Hook & Thesis, 70% Rule-of-Three Body with real examples, 15% Synthesis & Memorable Closing.",
        content11_12: "Craft high-impact speeches by weaving narrative tension with credible evidence, anticipating audience skepticism, and closing with an actionable challenge."
      }
    ]
  },
  {
    orderIndex: 4,
    title: "Picture Perception",
    summary: "Sharpen observation, visual interpretation, and structured storytelling from ambiguous scenes.",
    estimatedMinutes: 40,
    learningObjectives: [
      "Observe visual details objectively before jumping to assumptions.",
      "Construct coherent narratives (Setting, Characters, Challenge, Positive Action) from images.",
      "Distinguish facts visible in an image from reasonable inferences."
    ],
    realLifeExamples: {
      "6-8": "Looking at an illustration of students planting saplings near a dry playground, Tara identifies clues about teamwork and community care.",
      "9-10": "Karthik analyzes a news photograph of a crowded railway station and builds a structured story highlighting civic responsibility.",
      "11-12": "Priya completes a Picture Perception & Discussion Test (PPDT) style exercise with a realistic, solution-oriented leadership theme."
    },
    practicalActivities: {
      "6-8": "Observe a classroom poster for 30 seconds, list 5 factual objects, and write a 5-sentence positive story.",
      "9-10": "Inspect a community scene image and outline What led up to the moment, What is happening now, and What happens next.",
      "11-12": "Analyze a complex workplace or social photo, separate observable evidence from bias, and pitch a constructive resolution in 60 seconds."
    },
    studyNotes: {
      "6-8": "Look closely first: Who is in the picture? Where are they? What problem are they solving together?",
      "9-10": "Use the 3-Timeframe Story Rule: Past trigger -> Present action -> Practical outcome.",
      "11-12": "Picture perception tests assess mindset, observation accuracy, and constructive problem-solving—keep heroes realistic and action-driven."
    },
    practiceQuestions: [
      {
        prompt: "What is the difference between an observation and an inference when viewing an image?",
        hint: "What can your eyes prove vs. what does your mind guess?",
        sampleAnswer: "An observation is a directly visible fact (e.g., 'two students holding books'), while an inference is an interpretation (e.g., 'they are preparing for an exam')."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Observation vs. Interpretation",
        durationMinutes: 20,
        videoUrl: "",
        attachmentName: "Visual-Observation-Matrix.txt",
        content6_8: "When you look at a picture, train your eyes like a detective! First list what you truly see (people, expressions, objects, weather) before guessing what is happening.",
        content9_10: "Biases sneak in when we confuse assumptions with facts. Systematic scanning—foreground, midground, background, and body language—improves comprehension in academics and interviews.",
        content11_12: "Visual perception underpins design thinking, leadership assessments, and situational judgment. Practice separating raw visual cues from cultural or emotional projection."
      },
      {
        orderIndex: 2,
        title: "Building Constructive Visual Stories",
        durationMinutes: 20,
        videoUrl: "",
        attachmentName: "PPDT-Story-Framework.txt",
        content6_8: "Every picture story needs a main character, a realistic problem, a helpful action, and a happy or hopeful ending.",
        content9_10: "In timed picture-perception exercises, pick a central character matching the visual cues, define a clear goal, show collaborative effort, and conclude logically.",
        content11_12: "High-scoring visual narratives demonstrate practical agency—avoid melodrama or magical fixes, and emphasize planning, resourcefulness, and teamwork."
      }
    ]
  },
  {
    orderIndex: 5,
    title: "Cognitive Thinking",
    summary: "Develop critical thinking, creative problem-solving, metacognition, and bias awareness.",
    estimatedMinutes: 45,
    learningObjectives: [
      "Apply first-principles and root-cause thinking ('5 Whys') to everyday problems.",
      "Recognize common cognitive biases such as confirmation bias and bandwagon effect.",
      "Combine divergent brainstorming with convergent evaluation."
    ],
    realLifeExamples: {
      "6-8": "Instead of blaming bad luck for forgetting homework, Ishaan uses the '5 Whys' and discovers he packs his bag too late at night.",
      "9-10": "A student council uses pros-and-cons criteria instead of popularity votes to choose an eco-club initiative.",
      "11-12": "Zoya evaluates conflicting statistics in two articles by checking sample sizes, sources, and potential confirmation bias."
    },
    practicalActivities: {
      "6-8": "Solve a '5 Whys' puzzle on why a school garden plant dried up and propose two fixes.",
      "9-10": "Brainstorm 8 uses for recycled plastic bottles (divergent), then select the top 2 using a feasibility score (convergent).",
      "11-12": "Audit an online viral claim using a critical thinking checklist: Source, Evidence, Counter-arguments, and Bias."
    },
    studyNotes: {
      "6-8": "Asking 'Why?' five times helps find the real reason behind a problem, not just the surface symptom.",
      "9-10": "Divergent thinking creates many ideas without judging; convergent thinking filters the strongest ideas with logic.",
      "11-12": "Metacognition—thinking about how you think—protects against confirmation bias, anchoring, and rushed conclusions."
    },
    practiceQuestions: [
      {
        prompt: "What is confirmation bias?",
        hint: "Think about how people treat information that agrees with them.",
        sampleAnswer: "Confirmation bias is the tendency to search for, believe, or remember information that supports what we already think while ignoring contrary evidence."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Critical Thinking & Root-Cause Analysis",
        durationMinutes: 22,
        videoUrl: "",
        attachmentName: "5-Whys-Workbook.txt",
        content6_8: "Critical thinking means pausing to check facts and asking good questions instead of believing the very first answer you hear. Try the 5 Whys game to fix everyday challenges!",
        content9_10: "Root-cause analysis separates symptoms from causes. Pair the 5 Whys with cause-and-effect fishbone thinking to solve academic and project bottlenecks systematically.",
        content11_12: "First-principles reasoning strips a problem down to verified truths rather than copying conventional habits. Evaluate arguments by checking premises, evidence quality, and logical consistency."
      },
      {
        orderIndex: 2,
        title: "Creative Thinking & Overcoming Biases",
        durationMinutes: 23,
        videoUrl: "",
        attachmentName: "Cognitive-Biases-Reference.txt",
        content6_8: "Creativity grows when you ask 'What if?'. Practice brainstorming silly and serious ideas first, then pick the most helpful ones!",
        content9_10: "Learn to spot three everyday thinking traps: Bandwagon Effect (following the crowd), Confirmation Bias, and Fixed Mindset.",
        content11_12: "Combine lateral thinking techniques (SCAMPER, reverse brainstorming) with structured decision matrices to make sound academic and career choices."
      }
    ]
  },
  {
    orderIndex: 6,
    title: "Group Discussion",
    summary: "Contribute constructively in group discussions, build on peers' ideas, and reach consensus.",
    estimatedMinutes: 45,
    learningObjectives: [
      "Enter a group discussion smoothly without shouting over peers.",
      "Add value with structured points, examples, and respectful disagreement.",
      "Summarize diverse viewpoints to guide the group toward consensus."
    ],
    realLifeExamples: {
      "6-8": "During a class discussion on 'Uniforms vs. Casual Wear', Aarav listens to two classmates and connects both ideas into a balanced suggestion.",
      "9-10": "In a 6-student mock GD on 'Online Learning', Diya politely invites a quiet teammate to share her perspective.",
      "11-12": "Aman synthesizes three competing viewpoints in a college-prep GD into a clear 20-second closing summary."
    },
    practicalActivities: {
      "6-8": "Practice 3 polite starter phrases: 'I agree with...', 'Adding to that point...', and 'Another way to look at it is...'.",
      "9-10": "Run a 6-minute mini group discussion with clear roles: Initiator, Builder, Fact-Checker, and Summarizer.",
      "11-12": "Prepare a SPEL (Social, Political/Policy, Economic, Legal/Ethical) note sheet on a current topic and practice a 30-second constructive intervention."
    },
    studyNotes: {
      "6-8": "A group discussion is a team conversation, not a shouting match! Being polite and helpful makes you stand out.",
      "9-10": "Evaluators look for content quality, listening skills, leadership courtesy, and logical flow—not who speaks the loudest.",
      "11-12": "Use PREP (Point, Reason, Example, Point) for crisp 30-second entries and track group time to volunteer an inclusive summary."
    },
    practiceQuestions: [
      {
        prompt: "What should you do if a teammate has been quiet during a group discussion?",
        hint: "Think about inclusive leadership.",
        sampleAnswer: "Politely invite them to share their view, such as 'We haven't heard from Priya yet—what do you think about this angle?'"
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "GD Etiquette & Constructive Entry",
        durationMinutes: 22,
        videoUrl: "",
        attachmentName: "GD-Phrasebook.txt",
        content6_8: "Group discussions help teams make better choices together. Raise your hand or wait for a natural pause, acknowledge what your classmate said, and add one clear reason.",
        content9_10: "Understand the difference between a debate (winning an argument) and a GD (exploring a topic collaboratively). Use bridging phrases to disagree without offending.",
        content11_12: "Master GD evaluation rubrics: Knowledge Depth, Analytical Structure (SPEL/PESTEL), Collaborative Leadership, and Concise Synthesis."
      },
      {
        orderIndex: 2,
        title: "Structuring Points & Summarizing",
        durationMinutes: 23,
        videoUrl: "",
        attachmentName: "PREP-Summary-Guide.txt",
        content6_8: "Keep each turn short and clear: state your idea, give one reason why, and pass the turn politely.",
        content9_10: "Use the PREP method (Point -> Reason -> Example -> Point) so your contribution stays under 35 seconds and hits hard.",
        content11_12: "A great GD summary doesn't repeat everyone's names; it clusters the discussion into 2-3 core themes, notes areas of agreement, and states the balanced conclusion."
      }
    ]
  },
  {
    orderIndex: 7,
    title: "Debate Skills",
    summary: "Build evidence-backed arguments, spot logical fallacies, and deliver respectful rebuttals.",
    estimatedMinutes: 45,
    learningObjectives: [
      "Construct arguments using Claim, Evidence, and Impact (CEI).",
      "Identify common logical fallacies such as ad hominem and straw man.",
      "Deliver calm, structured rebuttals focused on ideas rather than individuals."
    ],
    realLifeExamples: {
      "6-8": "In a debate on 'Should homework be shorter?', Maya backs up her claim with a sleep-study fact instead of saying 'Homework is boring'.",
      "9-10": "Kabir counters an opponent's point by addressing their strongest example rather than attacking their speaking style.",
      "11-12": "Siddharth dismantles a false dichotomy in an inter-school parliamentary debate by proposing a nuanced policy compromise."
    },
    practicalActivities: {
      "6-8": "Write one 'For' and one 'Against' Claim + Reason card for 'Should school cafeterias ban packaged snacks?'",
      "9-10": "Draft a 60-second rebuttal using the 'They say / We show / Therefore' structure.",
      "11-12": "Spot and label 4 logical fallacies in sample editorial excerpts and rewrite them as valid evidence-based claims."
    },
    studyNotes: {
      "6-8": "Always argue with ideas and facts, never against a person! Use 'Claim + Because + Example'.",
      "9-10": "Preparation for both sides (Proposition and Opposition) doubles your strength because you can predict counter-arguments.",
      "11-12": "Weighing impacts—magnitude, probability, and timeframe—wins close debates when both teams have valid points."
    },
    practiceQuestions: [
      {
        prompt: "What are the three components of a CEI argument?",
        hint: "Claim, E..., I...",
        sampleAnswer: "Claim (your main point), Evidence (facts or examples), and Impact (why it matters)."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Building Strong Arguments (Claim–Evidence–Impact)",
        durationMinutes: 22,
        videoUrl: "",
        attachmentName: "Debate-CEI-Sheet.txt",
        content6_8: "An opinion becomes a strong argument when you add proof! Use Claim (what you believe), Evidence (a real fact or example), and Impact (why it helps people).",
        content9_10: "Learn how to frame clear motions, define key terms fairly, and build two to three non-overlapping constructive contentions backed by verifiable evidence.",
        content11_12: "Advanced argumentation integrates comparative impact calculus—demonstrating why your side's benefits outweigh the opponent's harms in scale and urgency."
      },
      {
        orderIndex: 2,
        title: "Rebuttal Strategies & Logical Fallacies",
        durationMinutes: 23,
        videoUrl: "",
        attachmentName: "Fallacies-Reference.txt",
        content6_8: "When replying to the other team, stay calm and polite. Address what they said ('My opponent mentioned..., however...'). Never make fun of a speaker.",
        content9_10: "Recognize and counter four major fallacies: Ad Hominem, Straw Man, Slippery Slope, and Hasty Generalization.",
        content11_12: "Execute surgical rebuttals using the 4-step clash method: Signpost, Summarize opponent claim accurately, Refute with logic/data, and Re-weigh impact."
      }
    ]
  },
  {
    orderIndex: 8,
    title: "Leadership and Teamwork",
    summary: "Lead with empathy, delegate fairly, resolve conflicts, and collaborate across diverse strengths.",
    estimatedMinutes: 45,
    learningObjectives: [
      "Understand servant leadership and shared team accountability.",
      "Delegate tasks based on teammate strengths and clear milestones.",
      "Navigate team disagreements constructively using win-win problem solving."
    ],
    realLifeExamples: {
      "6-8": "As science project captain, Aarush asks each teammate what role they enjoy—research, drawing, or presenting—so everyone contributes proudly.",
      "9-10": "When two club members disagree on event posters, Tanya mediates by listing shared goals first.",
      "11-12": "Harsh coordinates a 10-student school fest committee using shared checklists, backup plans, and recognition for behind-the-scenes volunteers."
    },
    practicalActivities: {
      "6-8": "Create a 'Team Strengths Map' for a 4-person group project assigning clear roles and deadlines.",
      "9-10": "Role-play a peer conflict over missed deadlines using 'I' statements and a shared recovery plan.",
      "11-12": "Design a RACI (Responsible, Accountable, Consulted, Informed) plan for a school community service drive."
    },
    studyNotes: {
      "6-8": "A leader isn't a boss who orders others around—a leader helps everyone succeed together!",
      "9-10": "Teams pass through Forming, Storming, Norming, and Performing stages. Patience during 'Storming' builds trust.",
      "11-12": "Effective leaders combine clarity of direction with psychological safety—crediting teammates publicly and coaching privately."
    },
    practiceQuestions: [
      {
        prompt: "What are Tuckman's four stages of team development?",
        hint: "Starts with Forming...",
        sampleAnswer: "Forming, Storming, Norming, and Performing."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Servant Leadership & Team Roles",
        durationMinutes: 22,
        videoUrl: "",
        attachmentName: "Team-Roles-Guide.txt",
        content6_8: "Great leaders listen, share credit, and step in to help when a teammate is stuck. Every role—planner, creator, checker, and speaker—matters equally.",
        content9_10: "Explore Tuckman's team stages (Forming, Storming, Norming, Performing) and learn how clear expectations prevent last-minute panic.",
        content11_12: "Contrast command-and-control habits with adaptive servant leadership. Practice delegating outcomes rather than micromanaging every step."
      },
      {
        orderIndex: 2,
        title: "Conflict Resolution & Accountability",
        durationMinutes: 23,
        videoUrl: "",
        attachmentName: "Conflict-Resolution-Playbook.txt",
        content6_8: "Disagreements happen in every team! Use calm 'I feel / I need' sentences instead of blaming, and focus on fixing the task together.",
        content9_10: "Apply interest-based negotiation: separate people from the problem, identify shared goals, and agree on concrete next steps.",
        content11_12: "Handle accountability gaps professionally through private check-ins, clear milestone tracking, and collaborative risk mitigation."
      }
    ]
  },
  {
    orderIndex: 9,
    title: "Time Management",
    summary: "Prioritize tasks effectively, beat procrastination, and balance academics, hobbies, and rest.",
    estimatedMinutes: 40,
    learningObjectives: [
      "Categorize tasks using the Eisenhower Urgent–Important Matrix.",
      "Use focused study blocks (Pomodoro) and realistic weekly planning.",
      "Recognize and overcome procrastination triggers without burnout."
    ],
    realLifeExamples: {
      "6-8": "Nikhil uses a 25-minute timer with zero phone distractions for math practice, then takes a 5-minute stretch break.",
      "9-10": "Shreya moves exam revision into Quadrant 2 (Important, Not Yet Urgent) so she avoids late-night cramming.",
      "11-12": "Aditya balances board exam preparation, entrance tests, and 7.5 hours of sleep using time-blocking and weekly reviews."
    },
    practicalActivities: {
      "6-8": "Sort 6 sample school and home tasks into 'Do First', 'Plan Soon', and 'Do Later' buckets.",
      "9-10": "Build a 5-day after-school study schedule using 25/5 focus blocks and buffer slots.",
      "11-12": "Audit how you spent 24 hours yesterday, identify two 'time leaks', and construct a balanced weekly time-block calendar."
    },
    studyNotes: {
      "6-8": "Big tasks feel scary only when they stay giant! Break homework into tiny 15-minute steps.",
      "9-10": "Spend most of your planned energy in Quadrant 2 (Important, Not Urgent): steady revision, reading, and skill practice.",
      "11-12": "Energy management complements time management—schedule high-focus analytical work during your peak alertness window."
    },
    practiceQuestions: [
      {
        prompt: "Which quadrant of the Eisenhower Matrix represents long-term growth and planned exam prep?",
        hint: "It is important, before it turns into a crisis.",
        sampleAnswer: "Quadrant 2: Important but Not Urgent."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Prioritization & The Eisenhower Matrix",
        durationMinutes: 20,
        videoUrl: "",
        attachmentName: "Eisenhower-Planner.txt",
        content6_8: "Not every task is equally urgent! Learn to separate 'Must do today' from 'Can plan for Friday' so you still have time to play and rest.",
        content9_10: "The Eisenhower Matrix sorts tasks across Urgent vs. Important. Living in Quadrant 1 (emergencies) causes stress; planning in Quadrant 2 brings calm mastery.",
        content11_12: "Apply Pareto prioritization (80/20 rule) alongside the Eisenhower Matrix to allocate deep-work hours to high-leverage academic and career goals."
      },
      {
        orderIndex: 2,
        title: "Beating Procrastination & Deep Focus",
        durationMinutes: 20,
        videoUrl: "",
        attachmentName: "Pomodoro-Tracker.txt",
        content6_8: "Try the 5-Minute Start Rule: tell yourself you only need to work on a tough assignment for 5 minutes—starting is the hardest part!",
        content9_10: "Use the Pomodoro Technique (25 minutes focused study, 5 minutes break) and batch notifications to protect concentration.",
        content11_12: "Understand procrastination as emotional avoidance rather than laziness. Reduce friction by preparing your workspace, defining the next micro-action, and protecting sleep."
      }
    ]
  },
  {
    orderIndex: 10,
    title: "Logical Reasoning and Aptitude",
    summary: "Strengthen pattern recognition, deductive reasoning, data interpretation, and structured aptitude.",
    estimatedMinutes: 50,
    learningObjectives: [
      "Solve number, letter, and visual pattern sequences systematically.",
      "Apply deductive logic (syllogisms, seating/scheduling puzzles) accurately.",
      "Interpret percentages, ratios, and simple charts to make sound decisions."
    ],
    realLifeExamples: {
      "6-8": "Pranav uses elimination clues to figure out which friend owns which locker in a logic grid puzzle.",
      "9-10": "Lakshmi reads a school energy-usage bar chart to identify which month saw the steepest drop in electricity.",
      "11-12": "Rishabh solves timed quantitative comparison and conditional logic problems using structured tables instead of mental guesswork."
    },
    practicalActivities: {
      "6-8": "Solve a 4-clue seating puzzle by drawing a quick diagram instead of guessing in your head.",
      "9-10": "Analyze a 4-month classroom attendance and library chart to compute percentage growth.",
      "11-12": "Complete a timed mixed aptitude drill combining syllogisms, ratios, and data sufficiency."
    },
    studyNotes: {
      "6-8": "Always draw a table or sketch when solving logic puzzles—your paper remembers better than your brain under pressure!",
      "9-10": "Check differences between consecutive numbers first, then ratios or alternating sequences.",
      "11-12": "In aptitude tests, accuracy beats blind speed: eliminate impossible choices first and verify units on data interpretation charts."
    },
    practiceQuestions: [
      {
        prompt: "Find the next number in the sequence: 3, 6, 11, 18, 27, ?",
        hint: "Look at the difference added each step.",
        sampleAnswer: "38 (the differences increase by odd numbers: +3, +5, +7, +9, +11)."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Pattern Recognition & Deductive Puzzles",
        durationMinutes: 25,
        videoUrl: "",
        attachmentName: "Logic-Puzzles-Pack.txt",
        content6_8: "Patterns are hidden rules! Check if numbers are adding, multiplying, or alternating. For word puzzles, cross out impossible options one clue at a time.",
        content9_10: "Master Venn diagrams for syllogisms ('All A are B; Some B are C') and grid matrices for multi-variable scheduling puzzles.",
        content11_12: "Develop speed with precision for competitive exams: recognize classic sequence families, conditional statements (If P then Q), and contrapositive equivalence."
      },
      {
        orderIndex: 2,
        title: "Everyday Quantitative Aptitude & Data Sense",
        durationMinutes: 25,
        videoUrl: "",
        attachmentName: "Data-Interpretation-Notes.txt",
        content6_8: "Learn quick mental math tricks for percentages (10%, 25%, 50%) and ratios so you can compare sports stats or recipe amounts easily.",
        content9_10: "Read bar graphs, line charts, and pie charts carefully: check axis labels, scales, and units before calculating percentage change.",
        content11_12: "Tackle proportional reasoning, weighted averages, probability basics, and data-sufficiency traps common in college entrance and placement tests."
      }
    ]
  },
  {
    orderIndex: 11,
    title: "Digital Literacy and AI Awareness",
    summary: "Navigate the digital world safely, verify information, and use AI tools ethically and critically.",
    estimatedMinutes: 45,
    learningObjectives: [
      "Protect personal privacy, passwords, and digital safety online.",
      "Verify online information using lateral reading and source evaluation.",
      "Use AI tools responsibly as a learning partner while avoiding plagiarism and over-reliance."
    ],
    realLifeExamples: {
      "6-8": "Kavya spots a fake giveaway link asking for her school login and immediately closes it and informs a teacher.",
      "9-10": "Aravind uses an AI assistant to quiz himself on history flashcards instead of copying AI paragraphs into his essay.",
      "11-12": "Shruti fact-checks an AI-generated summary and catches a fabricated citation ('hallucination') before submitting her research report."
    },
    practicalActivities: {
      "6-8": "Complete a 'Safe vs. Unsafe Online Sharing' checklist and design a strong passphrase.",
      "9-10": "Practice writing a clear AI study prompt that asks for hints and explanations rather than ready-made answers.",
      "11-12": "Evaluate an AI-generated response for accuracy, bias, missing citations, and originality."
    },
    studyNotes: {
      "6-8": "Never share passwords, OTPs, home address, or school ID details online. Treat AI like a helpful tutor, not a copy machine.",
      "9-10": "AI models predict likely words—they can sound confident even when completely wrong (hallucinations). Always verify facts!",
      "11-12": "Practice ethical AI literacy: disclose AI assistance when required, protect private data from public prompts, and keep human judgment in the driver's seat."
    },
    practiceQuestions: [
      {
        prompt: "What is an AI hallucination?",
        hint: "Does AI always tell the truth when it doesn't know something?",
        sampleAnswer: "An AI hallucination occurs when an AI system generates false, fabricated, or inaccurate information while presenting it confidently."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Digital Safety, Privacy & Fact-Checking",
        durationMinutes: 22,
        videoUrl: "",
        attachmentName: "Digital-Safety-Handbook.txt",
        content6_8: "Stay safe online: use strong passphrases, turn on privacy settings, never click suspicious links, and ask a trusted adult or teacher if something feels uncomfortable.",
        content9_10: "Practice 'Lateral Reading': open a new tab to check who funds a website and whether reputable sources confirm a claim before sharing it.",
        content11_12: "Understand phishing patterns, two-factor authentication (2FA), data minimization, and how recommendation algorithms shape online feeds."
      },
      {
        orderIndex: 2,
        title: "Understanding AI & Ethical Use for Learning",
        durationMinutes: 23,
        videoUrl: "",
        attachmentName: "Ethical-AI-Charter.txt",
        content6_8: "AI learns patterns from huge amounts of text and images, not like a human brain with feelings. Use AI to explain tricky words or quiz you, never to cheat on homework!",
        content9_10: "Learn how generative AI works at a high level, why bias and hallucinations happen, and how to write clear prompts (Role + Context + Task + Constraints).",
        content11_12: "Build future-ready AI fluency: human-in-the-loop verification, academic integrity, intellectual property awareness, and privacy hygiene when prompting."
      }
    ]
  },
  {
    orderIndex: 12,
    title: "Career Guidance and Goal Setting",
    summary: "Explore diverse career pathways, align personal interests with strengths, and set SMART goals.",
    estimatedMinutes: 45,
    learningObjectives: [
      "Identify personal interests, values, and emerging skill clusters across industries.",
      "Transform vague wishes into concrete SMART goals (Specific, Measurable, Achievable, Relevant, Time-bound).",
      "Create a short-term and medium-term skill-building roadmap."
    ],
    realLifeExamples: {
      "6-8": "Tanvi loves art and technology, so she explores how UI designers and science illustrators combine creativity with computers.",
      "9-10": "Raghav turns 'I want to get better at speaking' into a SMART goal: 'Deliver two 2-minute speeches in club meetings by next month'.",
      "11-12": "Anjali maps three career options (Data Analytics, Public Policy, Product Management), comparing required subjects, portfolios, and mentorship steps."
    },
    practicalActivities: {
      "6-8": "Fill out an 'Interest + Strength Discovery' chart listing 3 careers you want to learn more about.",
      "9-10": "Rewrite 3 broad wishes into detailed SMART goals for this academic term.",
      "11-12": "Draft a 12-month Career & Portfolio Action Plan including subjects, projects, skills, and informational interviews."
    },
    studyNotes: {
      "6-8": "You don't have to pick one job forever today—stay curious and explore how school subjects connect to real careers!",
      "9-10": "SMART Goals = Specific, Measurable, Achievable, Relevant, Time-bound.",
      "11-12": "Careers today are multi-disciplinary. Combine domain depth with transferable skills (communication, data sense, adaptability) and documented projects."
    },
    practiceQuestions: [
      {
        prompt: "What does each letter in SMART goals stand for?",
        hint: "S-M-A-R-T",
        sampleAnswer: "Specific, Measurable, Achievable, Relevant, and Time-bound."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Exploring Strengths, Interests & Career Clusters",
        durationMinutes: 22,
        videoUrl: "",
        attachmentName: "Career-Clusters-Map.txt",
        content6_8: "Every career solves a problem for people! Explore clusters like STEM, Design & Media, Healthcare, Education, Environment, and Entrepreneurship.",
        content9_10: "Connect your favorite activities with core skills (Analytical, Creative, People-focused, Practical) using the Ikigai-inspired reflection lens.",
        content11_12: "Analyze evolving career landscapes, hybrid roles (e.g., Bio-informatics, EdTech, Sustainable Finance), and how to research degree or vocational pathways objectively."
      },
      {
        orderIndex: 2,
        title: "SMART Goals & Personal Action Roadmaps",
        durationMinutes: 23,
        videoUrl: "",
        attachmentName: "SMART-Goal-Canvas.txt",
        content6_8: "Instead of saying 'I want to read more', say 'I will read 15 pages every night for 2 weeks'. Clear goals help you celebrate real wins!",
        content9_10: "Break annual aspirations into quarterly SMART milestones and weekly habits, tracking progress without comparing yourself unfairly to others.",
        content11_12: "Build a living career roadmap linking academic targets, co-curricular evidence, skill certifications, and mentor feedback cycles."
      }
    ]
  },
  {
    orderIndex: 13,
    title: "Presentation Skills",
    summary: "Design clean, visual slide decks and deliver engaging story-driven presentations with confidence.",
    estimatedMinutes: 45,
    learningObjectives: [
      "Apply clean visual hierarchy: one key message per slide, readable fonts, and minimal text.",
      "Choose charts and visuals that clarify insights instead of cluttering slides.",
      "Handle audience Q&A calmly and honestly."
    ],
    realLifeExamples: {
      "6-8": "Instead of cramming 12 lines onto a slide, Kiran uses 3 short bullet points and one large labeled diagram of the water cycle.",
      "9-10": "Meenakshi replaces a dense table with a simple Recharts-style bar chart showing her school's recycling growth.",
      "11-12": "Varun structures a 6-slide capstone pitch: Problem, Data Insight, Solution Prototype, Impact, Roadmap, and Q&A."
    },
    practicalActivities: {
      "6-8": "Redesign a crowded 10-sentence slide into a clean 1-headline + 3-bullet + 1-visual layout.",
      "9-10": "Create a 4-slide storyboard for a school awareness topic with clear slide titles.",
      "11-12": "Prepare a 5-minute executive slide deck and practice answering 3 tough Q&A questions concisely."
    },
    studyNotes: {
      "6-8": "Slides are your visual helper, not your teleprompter! Never read full paragraphs off the screen.",
      "9-10": "Follow the 6x6 guideline: aim for concise bullets and high-contrast readable typography.",
      "11-12": "Use assertion-evidence slide titles (state the takeaway in the headline, show visual proof below) and master the 'Bridge & Answer' Q&A technique."
    },
    practiceQuestions: [
      {
        prompt: "Why should slides avoid full paragraphs of text?",
        hint: "What happens when an audience reads while you speak?",
        sampleAnswer: "Audiences cannot read dense paragraphs and listen attentively at the same time; concise keywords and visuals reinforce your spoken message."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Slide Design Principles & Visual Storytelling",
        durationMinutes: 22,
        videoUrl: "",
        attachmentName: "Slide-Design-Rules.txt",
        content6_8: "Make slides easy on the eyes: large dark text on a light background (or crisp white on dark), plenty of empty space, and one clear picture per slide.",
        content9_10: "Replace bullet walls with visual hierarchy: strong takeaway title, 3 short supporting phrases, and relevant icons or charts.",
        content11_12: "Adopt the Assertion–Evidence slide model used in top universities and industry briefings, ensuring every visual encodes a clear insight."
      },
      {
        orderIndex: 2,
        title: "Delivering Decks & Handling Q&A",
        durationMinutes: 23,
        videoUrl: "",
        attachmentName: "QA-Preparation-Guide.txt",
        content6_8: "Look at your classmates—not at the projector screen! If someone asks a question you don't know, say honestly: 'Great question, I will check and share tomorrow.'",
        content9_10: "Master slide transitions ('On our next slide, you'll notice...'), pointer discipline, and pausing before answering questions.",
        content11_12: "Navigate challenging Q&A rounds gracefully: listen fully, clarify ambiguous questions, answer directly in 30 seconds, and acknowledge valid limitations honestly."
      }
    ]
  },
  {
    orderIndex: 14,
    title: "Interview Skills",
    summary: "Prepare for school leadership, scholarship, and internship interviews using STAR storytelling.",
    estimatedMinutes: 50,
    learningObjectives: [
      "Answer behavioral questions effectively using the STAR framework (Situation, Task, Action, Result).",
      "Prepare authentic answers for common interview questions and thoughtful questions to ask interviewers.",
      "Demonstrate professional grooming, punctuality, and reflective self-awareness."
    ],
    realLifeExamples: {
      "6-8": "For a class monitor interview, Aarohi explains how she helped a new student feel welcome using a clear beginning, middle, and outcome.",
      "9-10": "Vikash answers 'Tell me about a challenge you faced' using STAR to describe fixing a last-minute science fair model failure.",
      "11-12": "Nandini closes a summer internship interview by asking two insightful questions about team mentorship and project goals."
    },
    practicalActivities: {
      "6-8": "Write a short 4-part story about a time you helped a friend or solved a school task.",
      "9-10": "Draft two STAR stories: one about teamwork and one about learning from a mistake.",
      "11-12": "Conduct a 10-minute mock interview covering 'Tell me about yourself', two STAR behavioral answers, and two closing questions."
    },
    studyNotes: {
      "6-8": "Interviews are friendly conversations to understand how you think and care about learning. Be honest and polite!",
      "9-10": "STAR = Situation, Task, Action (focus 60% here on what YOU did!), Result (what improved or what you learned).",
      "11-12": "Research the program or organization beforehand, align your STAR stories with their values, and send a concise thank-you note afterward."
    },
    practiceQuestions: [
      {
        prompt: "In the STAR interview framework, which letter should get the most detail and why?",
        hint: "Interviewers want to know what YOU personally contributed.",
        sampleAnswer: "Action (A), because interviewers want to understand the specific steps, decisions, and initiative you took."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Interview Readiness & The STAR Method",
        durationMinutes: 25,
        videoUrl: "",
        attachmentName: "STAR-Story-Bank.txt",
        content6_8: "When a teacher or panel asks about a project you worked on, tell a clear mini-story: Where were you? What needed doing? What did you do? How did it turn out?",
        content9_10: "The STAR method (Situation, Task, Action, Result) turns vague answers into memorable proof of initiative, teamwork, and resilience.",
        content11_12: "Build a 5-story STAR portfolio covering Leadership, Conflict Resolution, Failure & Growth, Analytical Problem-Solving, and Initiative."
      },
      {
        orderIndex: 2,
        title: "Common Questions & Post-Interview Reflection",
        durationMinutes: 25,
        videoUrl: "",
        attachmentName: "Interview-Questions-Checklist.txt",
        content6_8: "Practice polite openings ('Thank you for having me') and thoughtful questions like 'What is the most fun project this club does?'",
        content9_10: "Learn honest, growth-oriented ways to discuss weaknesses ('I used to rush drafts, so now I use a 2-step checklist') without sounding rehearsed.",
        content11_12: "Evaluate opportunities thoughtfully by preparing smart closing questions for interviewers and journaling feedback right after each mock session."
      }
    ]
  },
  {
    orderIndex: 15,
    title: "Final Assessment",
    summary: "Synthesize all Career Development Skills modules through a capstone reflection and comprehensive evaluation.",
    estimatedMinutes: 60,
    learningObjectives: [
      "Integrate communication, reasoning, leadership, time management, digital literacy, and career planning concepts.",
      "Demonstrate readiness for academic progression, teamwork, and real-world problem-solving.",
      "Complete the comprehensive Career Development Skills Final Assessment to earn your certificate."
    ],
    realLifeExamples: {
      "6-8": "Students review their favorite skill from Modules 1–14 and explain how they already used it at school or home.",
      "9-10": "Students connect communication, logical reasoning, and SMART goal setting into a cohesive personal development summary.",
      "11-12": "Graduating senior-school learners synthesize interview readiness, ethical AI use, leadership, and career roadmaps in a capstone evaluation."
    },
    practicalActivities: {
      "6-8": "Complete the 'My Top 3 Skills Reflection' worksheet before attempting the final quiz.",
      "9-10": "Review your module notes across Modules 1–14 and solve the practice synthesis scenarios.",
      "11-12": "Complete the Career Readiness Self-Audit and finish both the Final Assessment and Capstone Reflection Assignment."
    },
    studyNotes: {
      "6-8": "Read every question carefully, manage your timer calmly, and trust all the skills you practiced across the 14 modules!",
      "9-10": "Review key frameworks: PPF, 7 Cs, Rule of Three, 5 Whys, PREP, CEI, Eisenhower Matrix, STAR, and SMART.",
      "11-12": "The Final Assessment combines objective knowledge checks with scenario-based short/descriptive evaluation graded by your teacher."
    },
    practiceQuestions: [
      {
        prompt: "Which two frameworks from this course pair best when preparing for a scholarship interview?",
        hint: "Think about opening your introduction and answering behavioral questions.",
        sampleAnswer: "PPF (Present–Past–Future) for the opening introduction and STAR (Situation–Task–Action–Result) for behavioral stories."
      }
    ],
    lessons: [
      {
        orderIndex: 1,
        title: "Course Synthesis & Framework Review",
        durationMinutes: 25,
        videoUrl: "",
        attachmentName: "CDS-Complete-Revision-Sheet.txt",
        content6_8: "Congratulations on reaching Module 15! Look back at how far you have come—from introducing yourself clearly to working in teams, managing your time, and staying safe online.",
        content9_10: "Review all core CDS frameworks side-by-side: PPF, 7 Cs, Rule of Three, Observation vs. Inference, 5 Whys, PREP, CEI, Tuckman's Stages, Eisenhower Matrix, SMART, and STAR.",
        content11_12: "Bridge classroom mastery to life beyond school: integrate analytical thinking, ethical AI fluency, persuasive presentation, and career planning into a lifelong toolkit."
      },
      {
        orderIndex: 2,
        title: "Capstone Readiness & Certification Briefing",
        durationMinutes: 20,
        videoUrl: "",
        attachmentName: "Certification-Checklist.txt",
        content6_8: "To earn your SkillBridge Certificate, make sure your modules are marked complete and submit your Final Assessment carefully!",
        content9_10: "Before clicking Start on the Final Assessment, check your quiet environment, understand the timer and accommodation rules, and submit your capstone reflection.",
        content11_12: "Once your course completion reaches the school threshold and your Final Assessment passes teacher review, your verifiable QR-coded PDF Certificate unlocks automatically."
      }
    ]
  }
];
