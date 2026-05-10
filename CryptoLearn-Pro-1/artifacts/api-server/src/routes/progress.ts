import { Router } from "express";
import { db, paymentsTable, quizResultsTable, coursesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  const userId = session.userId as number | undefined;

  if (!userId) {
    res.json({
      userId: 0,
      completedCourses: [],
      quizResults: [],
      accessibleCourses: [],
    });
    return;
  }

  const quizResults = await db
    .select()
    .from(quizResultsTable)
    .where(eq(quizResultsTable.userId, userId));

  const payments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.userId, userId));

  const allCourses = await db.select().from(coursesTable);

  const accessibleCourseIds = allCourses
    .filter((c) => !c.isPaid || payments.some((p) => p.courseId === c.id && p.status === "verified"))
    .map((c) => c.id);

  const completedCourseIds = quizResults.filter((r) => r.passed).map((r) => r.courseId);

  res.json({
    userId,
    completedCourses: completedCourseIds,
    quizResults: quizResults.map((r) => ({
      courseId: r.courseId,
      score: r.score,
      total: r.total,
      passed: r.passed,
      completedAt: r.completedAt?.toISOString() ?? null,
    })),
    accessibleCourses: accessibleCourseIds,
  });
});

export default router;
