import { PALETTE, ZoneId } from '../../scene/constants/officeData';
import { CharacterAppearance, CharacterOutfit, PersonalityTrait } from '../../simulation/types';
import { Division, EmployeeRecord, OrganizationState } from '../types';

const INITIAL_TIMESTAMP = 1764750000000;

export const DESK_SLOT_OPTIONS: { id: string; label: string; zoneId: ZoneId }[] = [
  { id: 'director_desk', label: 'Director Suite Desk', zoneId: 'director' },
  { id: 'ws_nw', label: 'Open Workspace · NW', zoneId: 'workspace' },
  { id: 'ws_ne', label: 'Open Workspace · NE', zoneId: 'workspace' },
  { id: 'ws_sw', label: 'Open Workspace · SW', zoneId: 'workspace' },
  { id: 'ws_se', label: 'Open Workspace · SE', zoneId: 'workspace' },
  { id: 'research_desk', label: 'Research Corner Desk', zoneId: 'research' },
  { id: 'creative_desk', label: 'Creative Corner Desk', zoneId: 'creative' },
  { id: 'reception_desk', label: 'Reception Front Desk', zoneId: 'reception' },
];

export const SECONDARY_SLOT_BY_ZONE: Record<ZoneId, string[]> = {
  director: ['director_bookshelf', 'meeting_whiteboard'],
  workspace: ['research_bookshelf', 'meeting_whiteboard'],
  meeting: ['meeting_whiteboard', 'storage_shelf'],
  research: ['research_bookshelf', 'meeting_whiteboard'],
  creative: ['creative_moodboard', 'meeting_whiteboard'],
  reception: ['storage_shelf', 'meeting_whiteboard'],
  breakroom: ['storage_shelf'],
  storage: ['storage_shelf', 'meeting_whiteboard'],
};

export const OUTFIT_PRESETS: CharacterOutfit[] = [
  { label: 'Terracotta Blazer', topColor: '#d9825b', bottomColor: '#5c534b', shoeColor: '#4a3d35', accessory: 'glasses' },
  { label: 'Sage Knit Sweater', topColor: '#7fb084', bottomColor: '#626a73', shoeColor: '#faf6ee', accessory: 'none' },
  { label: 'Sky Blue Blouse', topColor: '#8eb6cc', bottomColor: '#e8dcc8', shoeColor: '#c87653', accessory: 'none' },
  { label: 'Apricot Pullover', topColor: '#f2b88c', bottomColor: '#545b63', shoeColor: '#faf6ee', accessory: 'none' },
  { label: 'Mustard Cardigan & Beret', topColor: '#ebc14b', bottomColor: '#6e8c78', shoeColor: '#a97442', accessory: 'beret' },
  { label: 'Powder Blue Shirt', topColor: '#a8cbe0', bottomColor: '#6d5c4e', shoeColor: '#494542', accessory: 'glasses' },
  { label: 'Moss Green Jacket & Tie', topColor: '#6fa37b', bottomColor: '#f6ebd8', shoeColor: '#8d5b3e', accessory: 'tie' },
];

export const APPEARANCE_PRESETS: CharacterAppearance[] = [
  { skinColor: '#f3d2b8', hairColor: '#6d4732', hairStyle: 'bob' },
  { skinColor: '#f6d8bd', hairColor: '#3a3432', hairStyle: 'short' },
  { skinColor: '#dca982', hairColor: '#332926', hairStyle: 'ponytail' },
  { skinColor: '#f5d4bc', hairColor: '#c9935b', hairStyle: 'parted' },
  { skinColor: '#f7dec8', hairColor: '#2e2a2c', hairStyle: 'bun' },
  { skinColor: '#cfa07a', hairColor: '#2a2626', hairStyle: 'short' },
];

export const PERSONALITY_OPTIONS: { trait: PersonalityTrait; label: string }[] = [
  { trait: 'diligent', label: 'Diligent & Steady' },
  { trait: 'social', label: 'Social & Warm' },
  { trait: 'quiet', label: 'Quiet & Analytical' },
  { trait: 'active', label: 'Active & Curious' },
  { trait: 'creative', label: 'Creative & Expressive' },
];

export const DIVISION_COLORS: string[] = [
  PALETTE.softBlue,
  PALETTE.gentleOrange,
  PALETTE.terracottaPot,
  PALETTE.mutedGreen,
  PALETTE.porchSunnyYellow,
  PALETTE.dioramaRim,
];

const DEFAULT_DIVISIONS: Division[] = [
  {
    id: 'div_engineering',
    name: 'Engineering & Systems',
    code: 'ENG',
    description: 'Builds core virtual office architecture, internal tools, and reliable system integrations.',
    accentColor: '#7fb084',
    zoneId: 'workspace',
    managerId: 'liam',
    isActive: true,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'div_creative',
    name: 'Creative & Content Studio',
    code: 'CRE',
    description: 'Shapes brand visuals, editorial presentation, and product storytelling pending Owner approval.',
    accentColor: '#e69b6c',
    zoneId: 'creative',
    managerId: 'sora',
    isActive: true,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'div_research',
    name: 'Research & Intelligence',
    code: 'RES',
    description: 'Conducts market benchmarks, factual validation, and structured product research.',
    accentColor: '#c9935b',
    zoneId: 'research',
    managerId: 'arjun',
    isActive: true,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'div_operations',
    name: 'Operations & Reception',
    code: 'OPS',
    description: 'Coordinates studio scheduling, internal documentation handoffs, and front-desk hospitality.',
    accentColor: '#8eb6cc',
    zoneId: 'reception',
    managerId: 'maya',
    isActive: true,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
];

const DEFAULT_EMPLOYEES: EmployeeRecord[] = [
  {
    id: 'elena',
    name: 'Elena Vance',
    title: 'Direktur Pusat',
    roleTier: 'central_director',
    divisionId: null,
    supervisorId: 'owner_primary',
    jobDescription:
      'Sole Central Director overseeing every company division, aligning operational plans, consolidating manager reports, and preparing product & publication proposals for Owner approval.',
    personality: 'diligent',
    personalityLabel: 'Diligent & Steady',
    communicationStyle: 'Clear, decisive, cross-functional executive summaries',
    skills: ['Company Governance', 'Cross-Division Planning', 'Executive Reporting', 'Quality Gatekeeping'],
    workInstructions:
      'Operate as the sole Central Director for the entire company. Monitor all divisions, synthesize updates from Division Managers, ensure no product enters content production and no written draft is published without explicit Owner approval, and escalate final sign-off items cleanly.',
    responsibilities: [
      'Oversee all active company divisions and receive direct reports from every Division Manager',
      'Audit cross-division priorities and resolve inter-team resource bottlenecks',
      'Submit final product and editorial deliverables to the Owner for mandatory approval',
    ],
    isActive: true,
    homeDeskSlotId: 'director_desk',
    preferredSecondarySlotIds: ['director_bookshelf', 'meeting_whiteboard'],
    outfit: OUTFIT_PRESETS[0],
    appearance: APPEARANCE_PRESETS[0],
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'liam',
    name: 'Liam Chen',
    title: 'Engineering Division Manager',
    roleTier: 'division_manager',
    divisionId: 'div_engineering',
    supervisorId: 'elena',
    jobDescription:
      'Leads the Engineering & Systems division, assigns technical build scopes to engineering staff, maintains local-first reliability, and reports division milestones to the Central Director.',
    personality: 'quiet',
    personalityLabel: 'Quiet & Analytical',
    communicationStyle: 'Concise, technical, risk-aware status briefs',
    skills: ['System Architecture', 'TypeScript Engineering', 'Code Review', 'Division Leadership'],
    workInstructions:
      'Manage only the Engineering & Systems division. Break technical specs into verifiable deliverables for engineering staff, safeguard zero-cost local reliability, and send concise engineering progress and blocker reports directly to the Central Director.',
    responsibilities: [
      'Lead Engineering & Systems daily execution and supervise engineers in the division',
      'Review architecture quality, TypeScript safety, and performance budgets',
      'Report division status, risks, and readiness directly to the Central Director',
    ],
    isActive: true,
    homeDeskSlotId: 'ws_nw',
    preferredSecondarySlotIds: ['research_bookshelf'],
    outfit: OUTFIT_PRESETS[1],
    appearance: APPEARANCE_PRESETS[1],
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'maya',
    name: 'Maya Patel',
    title: 'Operations Division Manager',
    roleTier: 'division_manager',
    divisionId: 'div_operations',
    supervisorId: 'elena',
    jobDescription:
      'Manages Operations & Reception workflows, tracks approval checklists for Owner sign-off, coordinates staff schedules, and briefs the Central Director.',
    personality: 'social',
    personalityLabel: 'Social & Warm',
    communicationStyle: 'Structured, supportive, action-oriented coordination',
    skills: ['Operations Coordination', 'Approval Gate Tracking', 'Team Scheduling', 'Process Hygiene'],
    workInstructions:
      'Supervise the Operations & Reception division exclusively. Keep internal handoffs tidy, verify every product or writing item carries an explicit Owner-approval checklist before moving forward, and report operational readiness to the Central Director.',
    responsibilities: [
      'Manage Operations & Reception staff and daily studio logistics',
      'Maintain transparent handoff records between Research, Creative, and Director review',
      'Escalate scheduling conflicts and approval bottlenecks to the Central Director',
    ],
    isActive: true,
    homeDeskSlotId: 'ws_ne',
    preferredSecondarySlotIds: ['meeting_whiteboard', 'storage_shelf'],
    outfit: OUTFIT_PRESETS[2],
    appearance: APPEARANCE_PRESETS[2],
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'noah',
    name: 'Noah Brooks',
    title: 'AI Systems Builder',
    roleTier: 'employee',
    divisionId: 'div_engineering',
    supervisorId: 'liam',
    jobDescription:
      'Implements modular software components, structured data schemas, and internal tooling under the Engineering Division Manager.',
    personality: 'active',
    personalityLabel: 'Active & Curious',
    communicationStyle: 'Enthusiastic, practical, prototype-focused updates',
    skills: ['Modular TypeScript', 'Data Persistence', '3D Web Integration', 'Tooling'],
    workInstructions:
      'Execute engineering tasks assigned by the Engineering Division Manager. Prioritize clean modular interfaces, strict type contracts, and zero-cost local tooling without triggering unapproved external services.',
    responsibilities: [
      'Build and test modular product features assigned within Engineering & Systems',
      'Document technical assumptions and implementation notes for Manager review',
      'Collaborate with Research on structured specifications before coding',
    ],
    isActive: true,
    homeDeskSlotId: 'ws_sw',
    preferredSecondarySlotIds: ['storage_shelf', 'research_bookshelf'],
    outfit: OUTFIT_PRESETS[3],
    appearance: APPEARANCE_PRESETS[3],
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'sora',
    name: 'Sora Takahashi',
    title: 'Creative Division Manager',
    roleTier: 'division_manager',
    divisionId: 'div_creative',
    supervisorId: 'elena',
    jobDescription:
      'Directs the Creative & Content Studio division, curates visual direction and written content drafts, and submits work through the Central Director for mandatory Owner approval prior to publication.',
    personality: 'creative',
    personalityLabel: 'Creative & Expressive',
    communicationStyle: 'Visual, empathetic, craft-driven storytelling',
    skills: ['Visual Direction', 'Editorial Craft', 'Brand Consistency', 'Creative Review'],
    workInstructions:
      'Lead the Creative & Content Studio division only. Never start content production before Owner product sign-off is confirmed, and never publish any written or visual piece automatically—always route drafts for Owner approval via the Central Director.',
    responsibilities: [
      'Steer Creative & Content Studio aesthetics, typography, and editorial standards',
      'Ensure content production waits for confirmed Owner product approval',
      'Package finished drafts for Central Director review and Owner publication sign-off',
    ],
    isActive: true,
    homeDeskSlotId: 'creative_desk',
    preferredSecondarySlotIds: ['creative_moodboard'],
    outfit: OUTFIT_PRESETS[4],
    appearance: { skinColor: '#f7dec8', hairColor: '#2e2a2c', hairStyle: 'bob' },
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'arjun',
    name: 'Arjun Nair',
    title: 'Research Division Manager',
    roleTier: 'division_manager',
    divisionId: 'div_research',
    supervisorId: 'elena',
    jobDescription:
      'Leads Research & Intelligence, oversees evidence-backed product validation briefs, and delivers structured insights to the Central Director.',
    personality: 'quiet',
    personalityLabel: 'Quiet & Analytical',
    communicationStyle: 'Measured, evidence-led, citation-disciplined memos',
    skills: ['Market Research', 'Product Feasibility', 'Competitive Analysis', 'Technical Synthesis'],
    workInstructions:
      'Manage the Research & Intelligence division exclusively. Ground every product brief in verifiable evidence, highlight assumptions and cost constraints clearly (Rp0 rule), and present validated briefs to the Central Director.',
    responsibilities: [
      'Direct research inquiries and feasibility studies within Research & Intelligence',
      'Deliver objective product briefs before Owner product approval decisions',
      'Maintain the internal reference library and factual validation standards',
    ],
    isActive: true,
    homeDeskSlotId: 'research_desk',
    preferredSecondarySlotIds: ['research_bookshelf'],
    outfit: OUTFIT_PRESETS[5],
    appearance: APPEARANCE_PRESETS[5],
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'clara',
    name: 'Clara Meyer',
    title: 'Front Desk & Ops Specialist',
    roleTier: 'employee',
    divisionId: 'div_operations',
    supervisorId: 'maya',
    jobDescription:
      'Supports Operations & Reception with welcoming coordination, archive organization, and internal office readiness.',
    personality: 'social',
    personalityLabel: 'Social & Welcoming',
    communicationStyle: 'Warm, attentive, reliable follow-through',
    skills: ['Guest Hospitality', 'Archive Organization', 'Schedule Support', 'Office Coordination'],
    workInstructions:
      'Serve under the Operations Division Manager at Reception & Ops. Keep studio records organized, greet incoming briefs, track document statuses accurately, and escalate cross-division requests cleanly.',
    responsibilities: [
      'Maintain organized front-desk logs and studio resource readiness',
      'Assist the Operations Division Manager with internal status updates',
      'Keep shared supplies and documentation archives up to date',
    ],
    isActive: true,
    homeDeskSlotId: 'reception_desk',
    preferredSecondarySlotIds: ['storage_shelf', 'meeting_whiteboard'],
    outfit: OUTFIT_PRESETS[6],
    appearance: { skinColor: '#f4d3ba', hairColor: '#9e563b', hairStyle: 'bun' },
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
];

export function createDefaultOrganizationState(): OrganizationState {
  return {
    schemaVersion: 1,
    company: {
      id: 'company_virtual_office',
      name: 'Virtual Office AI Studio',
      tagline: 'Multi-Division Cozy AI Workplace',
      description:
        'A structured, zero-cost AI project studio governed by the Owner, unified under one Central Director, and executed across specialized divisions.',
      approvalPolicies: {
        productApprovalBeforeContent: true,
        writingApprovalBeforePublish: true,
        forbidAutoPublishWithoutOwner: true,
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
    owner: {
      id: 'owner_primary',
      name: 'Studio Owner',
      title: 'Owner & Pemegang Keputusan Akhir',
      decisionMandate:
        'Final authority over company direction, mandatory product sign-off before content production, and mandatory approval of all written deliverables prior to publication.',
      updatedAt: INITIAL_TIMESTAMP,
    },
    divisions: DEFAULT_DIVISIONS.map((d) => ({ ...d })),
    employees: DEFAULT_EMPLOYEES.map((e) => ({
      ...e,
      skills: [...e.skills],
      responsibilities: [...e.responsibilities],
      preferredSecondarySlotIds: [...e.preferredSecondarySlotIds],
      outfit: { ...e.outfit },
      appearance: { ...e.appearance },
    })),
    lastSavedAt: INITIAL_TIMESTAMP,
  };
}
