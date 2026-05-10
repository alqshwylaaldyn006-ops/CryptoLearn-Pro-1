import { Router } from "express";
import { db, quizQuestionsTable, quizResultsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { SubmitQuizBody } from "@workspace/api-zod";

const router = Router();

router.post("/:courseId/submit", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  const userId = session.userId as number | undefined;
  const courseId = parseInt(req.params.courseId);

  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  if (isNaN(courseId)) {
    res.status(400).json({ error: "Invalid courseId" });
    return;
  }

  const parsed = SubmitQuizBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const questions = await db
    .select()
    .from(quizQuestionsTable)
    .where(eq(quizQuestionsTable.courseId, courseId));

  if (questions.length === 0) {
    res.status(404).json({ error: "No quiz for this course" });
    return;
  }

  const { answers } = parsed.data;
  let score = 0;

  for (const ans of answers) {
    const q = questions.find((q) => q.id === ans.questionId);
    if (q && q.correctIndex === ans.selectedIndex) {
      score++;
    }
  }

  const total = questions.length;
  const passed = score >= Math.ceil(total * 0.6);

  // Delete existing result and save new one
  await db
    .delete(quizResultsTable)
    .where(and(eq(quizResultsTable.userId, userId), eq(quizResultsTable.courseId, courseId)));

  await db.insert(quizResultsTable).values({
    userId,
    courseId,
    score,
    total,
    passed,
    completedAt: new Date(),
  });

  res.json({
    courseId,
    score,
    total,
    passed,
    completedAt: new Date().toISOString(),
  });
});

router.get("/:courseId/result", async (req, res): Promise<void> => {
  const session = req.session as Record<string, unknown>;
  const userId = session.userId as number | undefined;
  const courseId = parseInt(req.params.courseId);

  if (!userId) {
    res.json({ courseId, score: 0, total: 0, passed: false, completedAt: null });
    return;
  }

  const results = await db
    .select()
    .from(quizResultsTable)
    .where(and(eq(quizResultsTable.userId, userId), eq(quizResultsTable.courseId, courseId)))
    .limit(1);

  if (results.length === 0) {
    res.json({ courseId, score: 0, total: 0, passed: false, completedAt: null });
    return;
  }

  const r = results[0];
  res.json({
    courseId: r.courseId,
    score: r.score,
    total: r.total,
    passed: r.passed,
    completedAt: r.completedAt?.toISOString() ?? null,
  });
});

export default router;
