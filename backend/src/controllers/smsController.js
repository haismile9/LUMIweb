import getRedisClient from "../config/redis.js";

export const sendSMS = async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ message: "phoneNumber là bắt buộc" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const redis = await getRedisClient();
    await redis.setEx(`otp:${phoneNumber}`, 300, otp);

    return res.status(200).json({
      message: "SMS sent successfully",
      ...(process.env.NODE_ENV === "development" && { otp }),
    });
  } catch (error) {
    console.error("Error sending SMS:", error);
    return res.status(500).json({ message: "Failed to send SMS" });
  }
};