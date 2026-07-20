/**
 * PostLoginIntroContext — decouples "post-login intro animation" from navigation.
 *
 * Problem: the old approach (loginStage="post" → navigate inside onComplete)
 * caused RequireAuth to race. Navigation happened AFTER the animation, so
 * RequireAuth sometimes saw an unauthenticated state.
 *
 * Fix: on successful login we:
 *   1. navigate() to the destination IMMEDIATELY (auth state already set)
 *   2. call triggerIntro() to show the IntroExperience as a portal overlay
 *      on top of the real destination page
 *   3. when the user clicks Go, the overlay clears — destination page is revealed
 */

import { createContext, useContext, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { IntroExperience } from "../components/IntroExperience";

interface PostLoginIntroContextValue {
  triggerIntro: (postLogin?: boolean) => void;
}

const PostLoginIntroContext = createContext<PostLoginIntroContextValue>({
  triggerIntro: () => {},
});

export function usePostLoginIntro() {
  return useContext(PostLoginIntroContext);
}

export function PostLoginIntroProvider({ children }: { children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  const [postLogin, setPostLogin] = useState(false);

  const triggerIntro = useCallback((pl = true) => {
    setPostLogin(pl);
    setShow(true);
  }, []);

  const handleComplete = useCallback(() => {
    setShow(false);
  }, []);

  return (
    <PostLoginIntroContext.Provider value={{ triggerIntro }}>
      {children}
      {show &&
        createPortal(
          <IntroExperience postLogin={postLogin} onComplete={handleComplete} />,
          document.body
        )}
    </PostLoginIntroContext.Provider>
  );
}
