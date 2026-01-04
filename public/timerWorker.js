// Web Worker for countdown timer - runs completely independently of main thread
let startTime = 0;
let initialTime = 0;
let isPaused = false;
let pausedTime = 0;
let totalPausedTime = 0;
let timerInterval = null;

self.onmessage = function(e) {
  const { command, data } = e.data;
  
  switch (command) {
    case 'start':
      initialTime = data.initialTime;
      startTime = performance.now();
      totalPausedTime = 0;
      pausedTime = 0;
      // Use the pause state from the start command, or default to false
      isPaused = data.isPaused || false;
      
      // Clear any existing interval
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      
      let lastSecond = -1;
      
      // Send initial update immediately
      self.postMessage({
        type: 'tick',
        timeLeft: initialTime,
        elapsed: 0
      });
      
      // Use setInterval in worker thread (runs independently of main thread)
      timerInterval = setInterval(() => {
        // Don't count time while paused, but keep the interval running
        if (isPaused) {
          return;
        }
        
        // Calculate elapsed time using performance.now() (accurate even if main thread blocks)
        const now = performance.now();
        const elapsed = (now - startTime - totalPausedTime) / 1000; // Convert to seconds
        const timeLeft = Math.max(0, Math.ceil(initialTime - elapsed));
        const currentSecond = Math.floor(elapsed);
        
        // Send update every second (when seconds change)
        if (currentSecond !== lastSecond) {
          lastSecond = currentSecond;
          
          // Always send update when seconds change
          self.postMessage({
            type: 'tick',
            timeLeft: timeLeft,
            elapsed: elapsed
          });
        }
        
        if (timeLeft <= 0) {
          clearInterval(timerInterval);
          timerInterval = null;
          self.postMessage({
            type: 'timeup'
          });
        }
      }, 100); // Check every 100ms for accuracy
      break;
      
    case 'pause':
      // Only pause if not already paused and timer is running
      if (!isPaused && timerInterval) {
        isPaused = true;
        pausedTime = performance.now();
      }
      break;
      
    case 'resume':
      // Only resume if currently paused
      if (isPaused) {
        if (pausedTime > 0) {
          const pauseDuration = performance.now() - pausedTime;
          totalPausedTime += pauseDuration;
        }
        pausedTime = 0;
        isPaused = false;
      }
      break;
      
    case 'reset':
      initialTime = data.initialTime || initialTime;
      startTime = performance.now();
      totalPausedTime = 0;
      pausedTime = 0;
      isPaused = false;
      break;
      
    case 'stop':
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      break;
      
    case 'getTime':
      if (!isPaused && startTime > 0) {
        const now = performance.now();
        const elapsed = (now - startTime - totalPausedTime) / 1000;
        const timeLeft = Math.max(0, Math.ceil(initialTime - elapsed));
        self.postMessage({
          type: 'currentTime',
          timeLeft: timeLeft
        });
      }
      break;
  }
};

