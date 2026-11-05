import { useQuery } from "@tanstack/react-query";
import { apiRequest, type PageResult } from "../../../lib/api/client";

export type StudentOverview = { tracked: number; preparing: number; upcomingDeadlines: number; unreadNotifications: number };
export type OfficerOverview = { draft: number; inReview: number; published: number; openQuestions: number };
export type AdminOverview = { users: number; scholarships: number; published: number; openQuestions: number; notifications: number };
export type Notice = { id: string; title: string; body: string; relatedPath: string | null; createdAtUtc: string; readAtUtc: string | null };
export type StudentQuestion = { id: string; scholarshipName: string; scholarshipId: string; subject: string; message: string; status: "Open"|"Answered"; reply: string | null; createdAtUtc: string; repliedAtUtc: string | null };
export type StudentQuestionStatusFilter = "all" | "pending" | "answered";
export type StudentQuestionCounts = { all: number; pending: number; answered: number };
export type Account = { id: string; email: string; firstName: string; lastName: string; emailConfirmed: boolean; isActive: boolean; isLocked: boolean; roles: string[] };
export function useOverview() { return useQuery({ queryKey: ["student", "overview"], queryFn: () => apiRequest<StudentOverview>("/dashboard") }); }
export function useNotifications(page: number, pageSize: number) { return useQuery({ queryKey: ["student", "notifications", page, pageSize], queryFn: () => apiRequest<PageResult<Notice>>(`/notifications?page=${page}&pageSize=${pageSize}`) }); }
export function useUnreadCount(enabled: boolean) { return useQuery({ queryKey: ["student", "unread-count"], queryFn: () => apiRequest<number>("/notifications/unread-count"), enabled, refetchInterval: 60_000 }); }
export function useStudentQuestions(page: number, size: number, status: StudentQuestionStatusFilter = "all") { return useQuery({ queryKey: ["student", "questions", status, page, size], queryFn: () => apiRequest<PageResult<StudentQuestion>>(`/questions?status=${status}&page=${page}&pageSize=${size}`) }); }
export function useStudentQuestionCounts() { return useQuery({ queryKey: ["student", "questions", "counts"], queryFn: () => apiRequest<StudentQuestionCounts>("/questions/counts") }); }
export function useOfficerQuestions(status: string, page: number, size: number, enabled = true) { return useQuery({ queryKey: ["osas", "questions", status, page, size], queryFn: () => apiRequest<PageResult<StudentQuestion>>(`/osas/questions?status=${status}&page=${page}&pageSize=${size}`), enabled }); }
export function useOfficerOverview() { return useQuery({ queryKey: ["osas", "overview"], queryFn: () => apiRequest<OfficerOverview>("/osas/overview") }); }
export function useAdminOverview() { return useQuery({ queryKey: ["admin", "overview"], queryFn: () => apiRequest<AdminOverview>("/admin/overview") }); }
