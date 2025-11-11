import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Invite from "@/models/Invite"; 

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, jobId, companyId, candidateCode, answers, blurCount, awayTimeSeconds } = body;

    if (!email || !jobId || !companyId || !candidateCode || !answers) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    await connectToDatabase();

    const { default: CandidateTest } = await import("@/models/CandidateTest");
    const { default: QuestionSet } = await import("@/models/QuestionSet");

    const test = await CandidateTest.findOne({
      email,
      jobId,
      companyId,
      candidateCode,
      testStatus: "started",
    });

    if (!test) {
      return NextResponse.json({ error: "Active test session not found." }, { status: 404 });
    }

    // --- ADD THIS LOG TO DEBUG ---
    console.log(">>> SUBMIT API: Found test document to update:", test);

    const questionSet = await QuestionSet.findOne({ questionSetId: test.questionSetId });
    if (!questionSet) {
      return NextResponse.json({ error: "QuestionSet not found" }, { status: 404 });
    }

    const answersBySection = questionSet.sections.map((section: any) => {
      const sectionAnswers = section.questions.map((q: any) => {
        const userAnswer = Array.isArray(answers) ? answers.find((a: any) => a.questionId === q.questionId) : null;
        return {
          questionId: q.questionId, prompt: q.prompt, type: q.type, options: q.options,
          answer: userAnswer ? userAnswer.answer : null,
        };
      });
      return { sectionName: section.sectionName, answers: sectionAnswers };
    });

    test.answers = answersBySection;
    test.testStatus = "submitted";
    test.blurCount = blurCount || 0;
    test.awayTimeSeconds = awayTimeSeconds || 0;
    await test.save();

    if (test.inviteId) {
      await Invite.findByIdAndUpdate(test.inviteId, { status: "submitted" });
      console.log(`>>> SUBMIT API: Successfully updated invite ${test.inviteId} to submitted.`);
    } else {
      console.error(">>> SUBMIT API: ERROR - inviteId not found on test document. Could not update invite status.");
    }

    return NextResponse.json({ message: "Test submitted successfully" });
  } catch (err) {
    console.error("Submit error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}