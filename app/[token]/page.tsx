import { connectToDatabase } from "@/lib/mongodb";
// --- REMOVE OLD HASHING FUNCTION ---
// import { hashInviteId } from "@/lib/crypto";
// --- ADD NEW DECRYPTION FUNCTION ---
import { decryptInviteToken } from "@/lib/fernet";

import Invite from "@/models/Invite";
import QuestionSet from "@/models/QuestionSet";
import CandidateTest from "@/models/CandidateTest";
import TestPageClient from "@/app/test/TestPageClient"; // Assuming the path is correct
import { Suspense } from "react";

// Basic error component (no changes needed)
function ErrorDisplay({ message }: { message: string }) {
    return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center text-center p-4">
            <div>
                <h1 className="text-3xl font-bold text-red-500 mb-4">Access Denied</h1>
                <p className="text-gray-300 text-lg">{message}</p>
            </div>
        </div>
    );
}

// This is a Server Component that handles all the logic
async function ValidateAndStartTest({ token }: { token: string }) {
  try {
    await connectToDatabase();

    // --- DECRYPTION LOGIC ---
    const decryptedId = decryptInviteToken(token);

    if (!decryptedId) {
      return <ErrorDisplay message="This invitation link is invalid, expired, or has been tampered with." />;
    }
    // --- END DECRYPTION LOGIC ---

    // --- UPDATED DATABASE QUERY ---
    // Find the invite using the original, decrypted ID
    const invite = await Invite.findOne({ inviteId: decryptedId });
    // console.log(`Decrypted ID: ${decryptedId}, Found Invite:`, invite); // For debugging

    if (!invite) {
      return <ErrorDisplay message="This invitation link is invalid or has expired." />;
    }
    
    if (invite.status !== "pending") {
      return <ErrorDisplay message="This invitation link has already been used." />;
    }

    const questionSet = await QuestionSet.findOne({ questionSetId: invite.questionSetId });
    if (!questionSet) {
      return <ErrorDisplay message="Could not find the associated assessment. Please contact support." />;
    }

    const now = new Date();
    const testDuration = 30; // minutes

    const newTest = await CandidateTest.create({
      inviteId: invite._id,
      email: invite.candidateEmail,
      jobId: questionSet.jobId,
      companyId: questionSet.companyId,
      candidateCode: questionSet.candidateCode,
      testStartTime: now,
      testDuration,
      questionSetId: questionSet.questionSetId,
      testStatus: "started",
      answers: [],
    });
    
    invite.status = "started";
    await invite.save();

    return (
      <TestPageClient
        sections={JSON.parse(JSON.stringify(questionSet.sections))}
        testDetails={{
            email: newTest.email,
            jobId: newTest.jobId,
            companyId: newTest.companyId,
            candidateCode: newTest.candidateCode,
            testStartTime: newTest.testStartTime.toISOString(),
            testDuration: newTest.testDuration,
        }}
      />
    );

  } catch (error) {
    console.error("Error validating invite:", error);
    return <ErrorDisplay message="A server error occurred. Please try the link again later." />;
  }
}

// The main page component uses Suspense for better loading feedback
export default function InvitePage({ params }: { params: { token: string } }) { // <-- Changed from inviteId to token
    const loadingUI = (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center text-center p-4">
            <p className="text-xl text-gray-400">Validating your invitation...</p>
        </div>
    );

    return (
        <Suspense fallback={loadingUI}>
            <ValidateAndStartTest token={params.token} /> {/* <-- Pass token */}
        </Suspense>
    );
}