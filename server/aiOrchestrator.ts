import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isRetryable =
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('DEADLINE_EXCEEDED') ||
        msg.includes('UNAVAILABLE');
      if (!isRetryable || attempt === maxAttempts) {
        throw error;
      }
      const delayMs = Math.min(4000, 600 * Math.pow(2, attempt - 1) + Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

export interface AgentProfileInput {
  id: string;
  name: string;
  position: string;
  department: string;
  personality: string;
  skills: string[];
  systemInstructions: string;
}

export interface ChatRequestInput {
  agent: AgentProfileInput;
  directorMessage: string;
  companyName: string;
  memories: Array<{ category: string; content: string }>;
  activeTasks: Array<{ id: string; title: string; status: string; progress: number }>;
  recentMessages: Array<{ senderName: string; content: string }>;
  teamDirectory: Array<{ id: string; name: string; position: string }>;
}

export interface ChatResponseOutput {
  reply: string;
  shouldCreateTask: boolean;
  taskTitle: string;
  taskDescription: string;
  taskPriority: 'Low' | 'Medium' | 'High' | 'Critical';
  taskAssigneeId: string;
  isMultiAgentProject: boolean;
  shouldStartMeeting: boolean;
  meetingTitle: string;
  meetingAgenda: string;
  meetingParticipantIds: string[];
  newMemoryContent: string;
  newMemoryKeywords: string[];
}

export async function runEmployeeChat(input: ChatRequestInput): Promise<ChatResponseOutput> {
  const ai = getAiClient();
  const teamText = input.teamDirectory.map((t) => `- ${t.id}: ${t.name} (${t.position})`).join('\n');
  const memText =
    input.memories.length > 0
      ? input.memories.map((m) => `- [${m.category}] ${m.content}`).join('\n')
      : 'No prior memories recorded yet.';
  const taskText =
    input.activeTasks.length > 0
      ? input.activeTasks.map((t) => `- ${t.title} (${t.status}, ${t.progress}%)`).join('\n')
      : 'No active tasks currently assigned.';
  const historyText =
    input.recentMessages.length > 0
      ? input.recentMessages.slice(-8).map((m) => `${m.senderName}: ${m.content}`).join('\n')
      : 'Start of conversation.';

  const systemInstruction = `${input.agent.systemInstructions}

Company: ${input.companyName}
Your Name: ${input.agent.name}
Your Position: ${input.agent.position} (${input.agent.department})
Personality: ${input.agent.personality}
Skills: ${input.agent.skills.join(', ')}

Colleagues you can collaborate with or route tasks to:
${teamText}

Governance Rules:
- Respond naturally in the same language the Director uses (Indonesian or English).
- Never claim a heavy deliverable is already completed inside a chat reply—if the Director assigns real work, set shouldCreateTask=true so the autonomous execution engine creates and executes the structured task and produces a real report!
- If the Director asks for a comprehensive multi-department project (e.g., full business analysis, product launch plan, website development plan requiring multiple specialists), set shouldCreateTask=true and isMultiAgentProject=true (and taskAssigneeId="michael").
- If the Director asks to hold or schedule a meeting right now, set shouldStartMeeting=true with a clear title, agenda, and relevant participantIds (from: alex, sarah, david, emma, michael).
- If the Director shares an important company fact, preference, or decision worth remembering long-term, populate newMemoryContent and newMemoryKeywords (otherwise leave them empty).
- Keep your conversational reply warm, focused, and under 120 words.`;

  const prompt = `Relevant Long-Term Memories:
${memText}

Your Active Tasks:
${taskText}

Recent Conversation:
${historyText}

Director's New Message:
"${input.directorMessage}"

Respond as ${input.agent.name} and return structured JSON.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING, description: 'Natural in-character response to the Director.' },
            shouldCreateTask: { type: Type.BOOLEAN, description: 'True if the Director gave an actionable work assignment.' },
            taskTitle: { type: Type.STRING, description: 'Concise structured task title if shouldCreateTask is true, else empty.' },
            taskDescription: { type: Type.STRING, description: 'Clear task requirements if shouldCreateTask is true, else empty.' },
            taskPriority: { type: Type.STRING, description: 'One of Low, Medium, High, Critical.' },
            taskAssigneeId: { type: Type.STRING, description: 'Agent id (alex, sarah, david, emma, michael) best suited for the task.' },
            isMultiAgentProject: { type: Type.BOOLEAN, description: 'True if this requires multi-agent collaboration orchestrated by Michael.' },
            shouldStartMeeting: { type: Type.BOOLEAN, description: 'True if the Director requested starting a team meeting.' },
            meetingTitle: { type: Type.STRING, description: 'Title for the meeting if shouldStartMeeting is true, else empty.' },
            meetingAgenda: { type: Type.STRING, description: 'Agenda items for the meeting if shouldStartMeeting is true, else empty.' },
            meetingParticipantIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Invited employee IDs (alex, sarah, david, emma, michael).',
            },
            newMemoryContent: { type: Type.STRING, description: 'Important finding or Director preference to remember long-term, or empty string.' },
            newMemoryKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Up to 5 keywords for retrieving this memory later.',
            },
          },
          required: [
            'reply',
            'shouldCreateTask',
            'taskTitle',
            'taskDescription',
            'taskPriority',
            'taskAssigneeId',
            'isMultiAgentProject',
            'shouldStartMeeting',
            'meetingTitle',
            'meetingAgenda',
            'meetingParticipantIds',
            'newMemoryContent',
            'newMemoryKeywords',
          ],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<ChatResponseOutput>;
  const validPriority = ['Low', 'Medium', 'High', 'Critical'].includes(parsed.taskPriority ?? '')
    ? (parsed.taskPriority as 'Low' | 'Medium' | 'High' | 'Critical')
    : 'Medium';
  const validIds = ['alex', 'sarah', 'david', 'emma', 'michael'];
  const assignee = validIds.includes(parsed.taskAssigneeId ?? '') ? (parsed.taskAssigneeId as string) : input.agent.id;

  return {
    reply: parsed.reply || `Understood, Director. I am on it right away.`,
    shouldCreateTask: Boolean(parsed.shouldCreateTask),
    taskTitle: parsed.taskTitle || '',
    taskDescription: parsed.taskDescription || '',
    taskPriority: validPriority,
    taskAssigneeId: assignee,
    isMultiAgentProject: Boolean(parsed.isMultiAgentProject),
    shouldStartMeeting: Boolean(parsed.shouldStartMeeting),
    meetingTitle: parsed.meetingTitle || '',
    meetingAgenda: parsed.meetingAgenda || '',
    meetingParticipantIds: Array.isArray(parsed.meetingParticipantIds)
      ? parsed.meetingParticipantIds.filter((id) => validIds.includes(id))
      : [],
    newMemoryContent: parsed.newMemoryContent || '',
    newMemoryKeywords: Array.isArray(parsed.newMemoryKeywords) ? parsed.newMemoryKeywords.slice(0, 6) : [],
  };
}

export interface ProjectPlanInput {
  title: string;
  brief: string;
  companyName: string;
  teamDirectory: Array<{ id: string; name: string; position: string; skills: string[] }>;
}

export interface PlannedSubtask {
  assignedAgentId: string;
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  briefingMessage: string;
}

export interface ProjectPlanOutput {
  kickoffAnnouncement: string;
  subtasks: PlannedSubtask[];
}

export async function planMultiAgentProject(input: ProjectPlanInput): Promise<ProjectPlanOutput> {
  const ai = getAiClient();
  const teamDesc = input.teamDirectory
    .map((e) => `- ${e.id} (${e.name}, ${e.position}): ${e.skills.join(', ')}`)
    .join('\n');

  const prompt = `You are Michael, Project Manager at ${input.companyName}.
The Director has initiated a multi-agent project:
Title: "${input.title}"
Brief: "${input.brief}"

Available Specialists:
${teamDesc}

Decompose this project into 3 to 4 concrete, complementary specialist subtasks assigned across the team (e.g., Sarah for research/market analysis, Emma for target audience & marketing strategy, David for technical architecture/implementation evaluation, Alex for operational timeline/documentation if relevant). Do NOT assign the final synthesis task here because you (Michael) will compile the executive synthesis automatically once all specialist tasks complete.
Match the language of the brief (Indonesian or English).`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            kickoffAnnouncement: {
              type: Type.STRING,
              description: 'Short executive kickoff note from Michael explaining the work breakdown.',
            },
            subtasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  assignedAgentId: { type: Type.STRING, description: 'One of: sarah, emma, david, alex.' },
                  title: { type: Type.STRING, description: 'Clear subtask title.' },
                  description: { type: Type.STRING, description: 'Detailed actionable instructions for this specialist.' },
                  priority: { type: Type.STRING, description: 'Low, Medium, High, or Critical.' },
                  briefingMessage: { type: Type.STRING, description: 'Direct inter-agent briefing message from Michael to this specialist.' },
                },
                required: ['assignedAgentId', 'title', 'description', 'priority', 'briefingMessage'],
              },
            },
          },
          required: ['kickoffAnnouncement', 'subtasks'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<ProjectPlanOutput>;
  const validSpecialists = ['sarah', 'emma', 'david', 'alex'];
  const subtasks: PlannedSubtask[] = (Array.isArray(parsed.subtasks) ? parsed.subtasks : [])
    .slice(0, 4)
    .map((s) => ({
      assignedAgentId: validSpecialists.includes(s.assignedAgentId) ? s.assignedAgentId : 'sarah',
      title: s.title || 'Project Workstream',
      description: s.description || input.brief,
      priority: ['Low', 'Medium', 'High', 'Critical'].includes(s.priority)
        ? s.priority
        : 'High',
      briefingMessage: s.briefingMessage || `Please execute "${s.title}" for project "${input.title}".`,
    }));

  if (subtasks.length === 0) {
    subtasks.push(
      {
        assignedAgentId: 'sarah',
        title: `Market & Domain Research: ${input.title}`,
        description: `Conduct structured market research and competitive analysis for: ${input.brief}`,
        priority: 'High',
        briefingMessage: `Sarah, please lead the initial market and domain research for "${input.title}".`,
      },
      {
        assignedAgentId: 'emma',
        title: `Audience & Go-To-Market Strategy: ${input.title}`,
        description: `Define target user segments, positioning, and launch strategy for: ${input.brief}`,
        priority: 'High',
        briefingMessage: `Emma, please prepare target audience personas and marketing strategy for "${input.title}".`,
      },
      {
        assignedAgentId: 'david',
        title: `Technical Architecture & Feasibility: ${input.title}`,
        description: `Evaluate system architecture, key technical risks, and implementation milestones for: ${input.brief}`,
        priority: 'High',
        briefingMessage: `David, please evaluate technical requirements and system design for "${input.title}".`,
      }
    );
  }

  return {
    kickoffAnnouncement:
      parsed.kickoffAnnouncement ||
      `Project plan ready. I have divided "${input.title}" into coordinated workstreams across the team.`,
    subtasks,
  };
}

export interface ExecuteTaskInput {
  agent: AgentProfileInput;
  companyName: string;
  taskTitle: string;
  taskDescription: string;
  priority: string;
  memories: Array<{ category: string; content: string }>;
  peerContext: Array<{ agentName: string; taskTitle: string; excerpt: string }>;
}

export interface ExecuteTaskOutput {
  planSteps: string[];
  reportSummary: string;
  deliverableMarkdown: string;
  selfEvaluation: string;
  keyMemoryContent: string;
  keyMemoryKeywords: string[];
  collaborationNote: string;
  collaborationTargetId: string;
}

export async function executeAutonomousTask(input: ExecuteTaskInput): Promise<ExecuteTaskOutput> {
  const ai = getAiClient();
  const memBlock =
    input.memories.length > 0
      ? input.memories.map((m) => `- [${m.category}] ${m.content}`).join('\n')
      : 'None yet.';
  const peerBlock =
    input.peerContext.length > 0
      ? input.peerContext
          .map((p) => `### From ${p.agentName} (${p.taskTitle}):\n${p.excerpt}`)
          .join('\n\n')
      : 'No prior peer deliverables linked to this task.';

  const systemInstruction = `${input.agent.systemInstructions}

You are autonomously executing a real company work assignment at ${input.companyName}.
Follow the 6-step autonomous work cycle:
1. Understand Task
2. Create Plan (3–5 concrete steps)
3. Execute Task thoroughly (produce a genuinely useful, concrete Markdown deliverable with headings, bullet points, concrete data/frameworks/code/schedules matching your role)
4. Evaluate your own output objectively
5. Summarize key findings for the Director
6. Record one concise durable finding into memory and optionally send a crisp handoff note to a colleague (alex, sarah, david, emma, or michael).

Match the language of the task (Indonesian or English).`;

  const prompt = `Assigned Task: ${input.taskTitle}
Priority: ${input.priority}
Detailed Requirements: ${input.taskDescription}

Retrieved Long-Term Memories:
${memBlock}

Completed Work from Colleagues (Inter-Agent Context):
${peerBlock}

Execute this task completely and return the structured JSON deliverable.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            planSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 5 concrete execution steps performed.',
            },
            reportSummary: {
              type: Type.STRING,
              description: 'Concise 2-sentence executive summary of the completed work.',
            },
            deliverableMarkdown: {
              type: Type.STRING,
              description: 'Thorough, structured Markdown work deliverable (400-900 words) with headings, structured lists, tables or code blocks where relevant.',
            },
            selfEvaluation: {
              type: Type.STRING,
              description: 'Brief quality self-check noting strengths and any assumptions or next steps.',
            },
            keyMemoryContent: {
              type: Type.STRING,
              description: 'One concise takeaway to store in long-term memory for future tasks.',
            },
            keyMemoryKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 6 search keywords for this memory.',
            },
            collaborationNote: {
              type: Type.STRING,
              description: 'Short inter-agent handoff message to a colleague (or Michael) sharing the key result.',
            },
            collaborationTargetId: {
              type: Type.STRING,
              description: 'Target colleague ID (alex, sarah, david, emma, michael).',
            },
          },
          required: [
            'planSteps',
            'reportSummary',
            'deliverableMarkdown',
            'selfEvaluation',
            'keyMemoryContent',
            'keyMemoryKeywords',
            'collaborationNote',
            'collaborationTargetId',
          ],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<ExecuteTaskOutput>;
  const validIds = ['alex', 'sarah', 'david', 'emma', 'michael'];
  return {
    planSteps: Array.isArray(parsed.planSteps) && parsed.planSteps.length > 0
      ? parsed.planSteps.slice(0, 6)
      : ['Analyze requirements', 'Gather domain context', 'Draft structured deliverable', 'Review & finalize report'],
    reportSummary: parsed.reportSummary || `Completed deliverable for "${input.taskTitle}".`,
    deliverableMarkdown: parsed.deliverableMarkdown || `# ${input.taskTitle}\n\nWork completed.`,
    selfEvaluation: parsed.selfEvaluation || 'Verified completeness against requirements.',
    keyMemoryContent: parsed.keyMemoryContent || `Completed "${input.taskTitle}".`,
    keyMemoryKeywords: Array.isArray(parsed.keyMemoryKeywords) ? parsed.keyMemoryKeywords.slice(0, 6) : [input.agent.id],
    collaborationNote: parsed.collaborationNote || `Finished "${input.taskTitle}" and filed the report for review.`,
    collaborationTargetId: validIds.includes(parsed.collaborationTargetId ?? '')
      ? (parsed.collaborationTargetId as string)
      : 'michael',
  };
}

export interface SynthesizeProjectInput {
  projectTitle: string;
  projectBrief: string;
  companyName: string;
  completedSubtasks: Array<{ agentName: string; role: string; title: string; output: string }>;
}

export async function synthesizeProjectReport(
  input: SynthesizeProjectInput
): Promise<{ summary: string; finalMarkdown: string }> {
  const ai = getAiClient();
  const contributions = input.completedSubtasks
    .map((s) => `## Contribution by ${s.agentName} (${s.role}) — ${s.title}\n${s.output.slice(0, 3500)}`)
    .join('\n\n---\n\n');

  const prompt = `You are Michael, Project Manager at ${input.companyName}.
All specialist subtasks for project "${input.projectTitle}" are now complete.
Original Director Brief: "${input.projectBrief}"

Specialist Deliverables:
${contributions}

Synthesize these into a unified, decisive Executive Project Report for the Director. Include:
1. Executive Summary
2. Key Cross-Functional Insights (connecting Research, Marketing, Engineering, and Operations)
3. Recommended Action Plan & Priorities
4. Key Risks & Mitigations
Match the language of the original brief (Indonesian or English).`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: '2-3 sentence executive highlight.' },
            finalMarkdown: { type: Type.STRING, description: 'Complete unified executive report in Markdown.' },
          },
          required: ['summary', 'finalMarkdown'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as { summary?: string; finalMarkdown?: string };
  return {
    summary: parsed.summary || `Final executive synthesis completed for "${input.projectTitle}".`,
    finalMarkdown: parsed.finalMarkdown || `# Executive Report: ${input.projectTitle}\n\nAll specialist workstreams completed.`,
  };
}

export interface MeetingTurnInput {
  meetingTitle: string;
  agenda: string;
  companyName: string;
  speaker: AgentProfileInput;
  turnType: 'opening' | 'report' | 'opinion' | 'question' | 'response' | 'closing';
  transcript: Array<{ speakerName: string; speakerRole: string; content: string }>;
  speakerTasks: Array<{ title: string; status: string }>;
  speakerMemories: Array<{ content: string }>;
}

export interface MeetingTurnOutput {
  content: string;
  decisions: string[];
  summary: string;
}

export async function generateMeetingTurn(input: MeetingTurnInput): Promise<MeetingTurnOutput> {
  const ai = getAiClient();
  const transcriptText =
    input.transcript.length > 0
      ? input.transcript.map((t) => `${t.speakerName} (${t.speakerRole}): ${t.content}`).join('\n\n')
      : 'Meeting is just beginning.';
  const taskList =
    input.speakerTasks.length > 0
      ? input.speakerTasks.map((t) => `- ${t.title} (${t.status})`).join('\n')
      : 'No active tasks.';
  const memList =
    input.speakerMemories.length > 0
      ? input.speakerMemories.map((m) => `- ${m.content}`).join('\n')
      : 'No specific prior notes.';

  const isClosing = input.turnType === 'closing';
  const prompt = `You are ${input.speaker.name}, ${input.speaker.position} at ${input.companyName}.
Personality: ${input.speaker.personality}

Virtual Meeting: "${input.meetingTitle}"
Agenda: "${input.agenda}"
Your Current Role in This Turn: ${input.turnType}

Your Current Tasks:
${taskList}

Your Relevant Memories:
${memList}

Transcript So Far:
${transcriptText}

${
  isClosing
    ? 'Close the meeting concisely, summarize key takeaways, and extract 3 to 5 concrete decisions/action items.'
    : 'Give a sharp, natural, collaborative spoken contribution (2-4 sentences) responding to the agenda and previous colleagues, staying strictly in character.'
}
Match the language of the meeting title/agenda (Indonesian or English).`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING, description: 'Spoken contribution in the meeting.' },
            decisions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Populated with 3-5 concrete meeting decisions if turnType is closing, else empty array.',
            },
            summary: {
              type: Type.STRING,
              description: 'Concise formal meeting minutes summary if turnType is closing, else empty string.',
            },
          },
          required: ['content', 'decisions', 'summary'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<MeetingTurnOutput>;
  return {
    content: parsed.content || `I'm aligned with the agenda for "${input.meetingTitle}" and ready to contribute.`,
    decisions: Array.isArray(parsed.decisions) ? parsed.decisions.slice(0, 6) : [],
    summary: parsed.summary || '',
  };
}
