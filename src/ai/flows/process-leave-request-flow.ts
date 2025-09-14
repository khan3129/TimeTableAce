export function processLeaveRequestFlow(request) {
  const processedRequest = {
    ...request,
    status: "pending",
    submittedAt: new Date().toISOString(),
  };
  console.log("Processed leave request:", processedRequest);
  return { success: true, message: "Leave request submitted successfully!" };
}
