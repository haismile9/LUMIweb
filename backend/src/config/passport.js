import passport from "passport";
import GoogleStrategy from "passport-google-oauth20";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: '/auth/google/callback',
    },
    
    async (accessToken, refreshToken, profile, done) => {
      try {
        // profile chứa info Google user
        const googleId = profile.id;
        const email = profile.emails[0].value;
        const name = profile.displayName;

        // TODO: tìm user trong DB
        // let user = await User.findOne({ googleId })
        // nếu chưa có thì tạo mới

        const user = {
          id: 1,
          googleId,
          email,
          name,
        };

        return done(null, user);
      } catch (err) {
        return done(err, null);
      }
    }
  )

  

  
);

export default passport;