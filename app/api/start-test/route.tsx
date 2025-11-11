// app/api/start-test/route.ts

import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";

export async function POST(req: Request) {
  const body = await req.json();
  const { email, jobId, companyId, candidateCode } = body;

  if (!email || !jobId || !companyId || !candidateCode) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  await connectToDatabase();

  const { default: CandidateTest } = await import("@/models/CandidateTest");
  const { default: QuestionSet } = await import("@/models/QuestionSet");

  const existing = await CandidateTest.findOne({
    email,
    jobId,
    companyId,
    candidateCode,
  });

  const questionSet = await QuestionSet.findOne({
    candidateEmail: email,
    jobId,
    companyId,
  });
  // --- ADD THIS LINE FOR DEBUGGING ---
  console.log(">>> SERVER LOG: QuestionSet fetched from DB:", questionSet);

  if (existing) {
    if (existing.testStatus === "submitted") {
      return NextResponse.json(
        { error: "Test already submitted!" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      questionSetId: existing.questionSetId,
      testStartTime: existing.testStartTime,
      testDuration: existing.testDuration,
      sections: questionSet?.sections || [],
    });
  }

  if (!questionSet) {
    return NextResponse.json(
      { error: "No personalized test found for this candidate!" },
      { status: 404 }
    );
  }

  const now = new Date();
  const testDuration = 30; // minutes

  await CandidateTest.create({
    email,
    jobId,
    companyId,
    candidateCode,
    testStartTime: now,
    testDuration,
    questionSetId: questionSet.questionSetId,
    testStatus: "started",
    answers: [],
  });

  return NextResponse.json({
    questionSetId: questionSet.questionSetId,
    testStartTime: now,
    testDuration,
    sections: questionSet.sections,
  });
}