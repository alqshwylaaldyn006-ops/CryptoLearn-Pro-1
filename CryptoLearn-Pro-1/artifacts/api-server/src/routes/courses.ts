import { Router } from "express";
import { db, coursesTable, lessonsTable, quizQuestionsTable, paymentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/stats", async (req, res): Promise<void> => {
  res.json({
    totalCourses: 13,
    totalVideos: 12,
    simulatorBalance: 10000,
    totalStudents: 4872,
  });
});

router.get("/", async (req, res): Promise<void> => {
  const courses = await db.select().from(coursesTable).orderBy(coursesTable.order);
  const lessons = await db.select().from(lessonsTable);
  const questions = await db.select().from(quizQuestionsTable);

  const result = courses.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description,
    duration: c.duration,
    videoFilename: c.videoFilename,
    isPaid: c.isPaid,
    price: c.price,
    imageUrl: c.imageUrl,
    order: c.order,
    lessonsCount: lessons.filter((l) => l.courseId === c.id).length,
    quizCount: questions.filter((q) => q.courseId === c.id).length,
  }));

  res.json(result);
});

router.get("/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const courses = await db.select().from(coursesTable).where(eq(coursesTable.id, id)).limit(1);
  if (courses.length === 0) {
    res.status(404).json({ error: "Course not found" });
    return;
  }

  const course = courses[0];
  const lessons = await db.select().from(lessonsTable).where(eq(lessonsTable.courseId, id)).orderBy(lessonsTable.order);
  const questions = await db.select().from(quizQuestionsTable).where(eq(quizQuestionsTable.courseId, id));

  const quiz = questions.map((q) => ({
    id: q.id,
    question: q.question,
    options: JSON.parse(q.options) as string[],
    correctIndex: q.correctIndex,
  }));

  res.json({
    id: course.id,
    title: course.title,
    description: course.description,
    duration: course.duration,
    videoFilename: course.videoFilename,
    isPaid: course.isPaid,
    price: course.price,
    imageUrl: course.imageUrl,
    order: course.order,
    lessons,
    quiz,
  });
});

router.get("/:id/access", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const session = req.session as Record<string, unknown>;
  const userId = session.userId as number | undefined;

  const courses = await db.select().from(coursesTable).where(eq(coursesTable.id, id)).limit(1);
  if (courses.length === 0) {
    res.status(404).json({ error: "Course not found" });
    return;
  }

  const course = courses[0];

  if (!course.isPaid) {
    res.json({ hasAccess: true, reason: "free" });
    return;
  }

  if (!userId) {
    res.json({ hasAccess: false, reason: "not_authenticated" });
    return;
  }

  const payments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.userId, userId))
    .limit(100);

  const hasPaid = payments.some((p) => p.courseId === id && p.status === "verified");
  res.json({ hasAccess: hasPaid, reason: hasPaid ? "paid" : "not_paid" });
});

export default router;
