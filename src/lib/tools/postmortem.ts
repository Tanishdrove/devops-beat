export interface TimelineEntry {
  time: string;
  event: string;
}

export interface ActionItem {
  owner: string;
  task: string;
  priority: "P0" | "P1" | "P2";
}

export interface PostmortemInput {
  title: string;
  severity: "SEV-1" | "SEV-2" | "SEV-3";
  status: "Investigating" | "Mitigated" | "Resolved";
  duration: string;
  impact: string;
  rootCause: string;
  whys: string[];
  timeline: TimelineEntry[];
  actionItems: ActionItem[];
}

export function generatePostmortemMarkdown(data: PostmortemInput): string {
  const timelineMd = data.timeline
    .filter((t) => t.time.trim() || t.event.trim())
    .map((t) => `| \`${t.time}\` | ${t.event} |`)
    .join("\n");

  const whysMd = data.whys
    .filter((w) => w.trim())
    .map((w, i) => `${i + 1}. **Why?** ${w}`)
    .join("\n");

  const actionsMd = data.actionItems
    .filter((a) => a.task.trim())
    .map(
      (a) => `- [ ] **[${a.priority}]** ${a.task} *(Owner: ${a.owner || "Unassigned"})*`
    )
    .join("\n");

  return `# Incident Postmortem: ${data.title || "Untitled Incident"}

- **Severity:** \`${data.severity}\`
- **Status:** \`${data.status}\`
- **Duration:** ${data.duration || "TBD"}

## 1. Impact Summary
${data.impact || "_Describe customer/service impact._"}

## 2. Root Cause
${data.rootCause || "_Describe the underlying root cause._"}

## 3. 5 Whys Analysis
${whysMd || "_No 5 Whys entries added._"}

## 4. Incident Timeline (UTC)
| Time | Event |
| :--- | :--- |
${timelineMd || "| `00:00` | Incident detected |"}

## 5. Action Items
${actionsMd || "- [ ] Add follow-up preventive tasks"}
`;
}
