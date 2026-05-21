import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from './api';
import ChatInput from './components/ChatInput';
import ChatMessages from './components/ChatMessages';
import StepCard from './components/StepCard';
import StatsBar from './components/StatsBar';
import NudgeBanner from './components/NudgeBanner';
import TaskComplete from './components/TaskComplete';

const NUDGE_DELAY_MS = 2 * 60 * 1000; // 2 minutes

export default function App() {
  const [messages, setMessages] = useState([]);
  const [currentStep, setCurrentStep] = useState(null);
  const [progress, setProgress] = useState(null);
  const [taskName, setTaskName] = useState('');
  const [taskComplete, setTaskComplete] = useState(false);
  const [rewardMessage, setRewardMessage] = useState('');
  const [stats, setStats] = useState({
    points: 0,
    streak: 0,
    steps_completed_today: 0,
    tasks_completed: 0,
  });
  const [nudge, setNudge] = useState('');
  const [loading, setLoading] = useState(false);
  const [pointsPop, setPointsPop] = useState(false);

  const lastActivity = useRef(Date.now());

  // Load initial state
  useEffect(() => {
    loadState();
  }, []);

  // Nudge timer
  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = Date.now() - lastActivity.current;
      if (elapsed >= NUDGE_DELAY_MS && currentStep && !taskComplete) {
        fetchNudge();
      }
    }, 30000); // check every 30s

    return () => clearInterval(interval);
  }, [currentStep, taskComplete]);

  const resetActivity = useCallback(() => {
    lastActivity.current = Date.now();
    setNudge('');
  }, []);

  async function loadState() {
    try {
      const [stepData, statsData, chatData] = await Promise.all([
        api.getCurrentStep(),
        api.getStats(),
        api.getChatHistory(),
      ]);

      if (stepData.active && stepData.current_step) {
        setCurrentStep(stepData.current_step);
        setProgress(stepData.progress);
        setTaskName(stepData.task?.original_input || '');
      }

      setStats(statsData);

      if (chatData.messages) {
        setMessages(chatData.messages);
      }
    } catch (err) {
      console.error('Failed to load state:', err);
    }
  }

  async function fetchNudge() {
    try {
      const data = await api.getNudge();
      if (data.nudge) setNudge(data.nudge);
    } catch (err) {
      console.error('Nudge error:', err);
    }
  }

  async function handleSendTask(task) {
    resetActivity();
    setLoading(true);
    setTaskComplete(false);
    setRewardMessage('');

    // Add user message immediately
    setMessages((prev) => [...prev, { role: 'user', content: task }]);

    try {
      const data = await api.createTask(task);

      // Add AI response
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.message },
      ]);

      // Set up step tracking
      if (data.current_step) {
        setCurrentStep({
          step_text: data.current_step,
          step_order: 1,
        });
        setProgress({ completed: 0, total: data.total_steps });
        setTaskName(task);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Something went wrong. Try again?' },
      ]);
    }

    setLoading(false);
  }

  async function handleSendChat(message) {
    resetActivity();
    setLoading(true);

    setMessages((prev) => [...prev, { role: 'user', content: message }]);

    try {
      const data = await api.sendChat(message);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Something went wrong. Try again?' },
      ]);
    }

    setLoading(false);
  }

  async function handleCompleteStep() {
    resetActivity();
    setLoading(true);

    try {
      const data = await api.completeStep();

      // Show reward
      setRewardMessage(data.reward_message);
      setPointsPop(true);
      setTimeout(() => setPointsPop(false), 1200);

      // Update stats
      setStats((prev) => ({
        ...prev,
        points: data.total_points,
        streak: data.streak,
        steps_completed_today: prev.steps_completed_today + 1,
      }));

      // Update progress
      setProgress(data.progress);

      if (data.task_complete) {
        setTaskComplete(true);
        setCurrentStep(null);
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: '🎉 Task complete! You did it. Ready for the next one?',
          },
        ]);
      } else if (data.next_step) {
        setCurrentStep(data.next_step);
        setTimeout(() => setRewardMessage(''), 3000);
      }
    } catch (err) {
      console.error('Complete step error:', err);
    }

    setLoading(false);
  }

  async function handleSkipStep() {
    resetActivity();
    setLoading(true);

    try {
      const data = await api.skipStep();

      setProgress(data.progress);

      if (data.task_complete) {
        setTaskComplete(true);
        setCurrentStep(null);
      } else if (data.next_step) {
        setCurrentStep(data.next_step);
      }
    } catch (err) {
      console.error('Skip step error:', err);
    }

    setLoading(false);
  }

  function handleNewTask() {
    setTaskComplete(false);
    setCurrentStep(null);
    setProgress(null);
    setTaskName('');
    setRewardMessage('');
    loadState();
  }

  return (
    <div className="h-screen flex flex-col bg-gray-950">
      {/* Header */}
      <header className="relative border-b border-gray-800 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-xl">⚡</span>
          <h1 className="text-lg font-bold text-white tracking-tight">
            FocusFlow
          </h1>
        </div>
        <StatsBar stats={stats} />
        {pointsPop && (
          <div className="points-pop absolute right-6 top-2 text-violet-400 font-bold text-sm">
            +5
          </div>
        )}
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat panel */}
        <div className="flex-1 flex flex-col p-6 min-w-0">
          <NudgeBanner nudge={nudge} onDismiss={() => setNudge('')} />
          <div className="flex-1 overflow-hidden flex flex-col mt-2 mb-4">
            <ChatMessages messages={messages} />
          </div>
          <ChatInput
            onSendTask={handleSendTask}
            onSendChat={handleSendChat}
            loading={loading}
          />
        </div>

        {/* Step panel (right side — desktop) */}
        <div className="w-96 border-l border-gray-800 p-6 overflow-y-auto shrink-0 hidden md:block">
          {taskComplete ? (
            <TaskComplete stats={stats} onNewTask={handleNewTask} />
          ) : currentStep ? (
            <StepCard
              currentStep={currentStep}
              progress={progress}
              taskName={taskName}
              onComplete={handleCompleteStep}
              onSkip={handleSkipStep}
              rewardMessage={rewardMessage}
              loading={loading}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-600">
              <div className="text-center">
                <div className="text-3xl mb-3">🎯</div>
                <p className="text-sm">Your current step will appear here</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile step card (bottom sheet) */}
      {(currentStep || taskComplete) && (
        <div className="md:hidden border-t border-gray-800 p-4">
          {taskComplete ? (
            <TaskComplete stats={stats} onNewTask={handleNewTask} />
          ) : (
            <StepCard
              currentStep={currentStep}
              progress={progress}
              taskName={taskName}
              onComplete={handleCompleteStep}
              onSkip={handleSkipStep}
              rewardMessage={rewardMessage}
              loading={loading}
            />
          )}
        </div>
      )}
    </div>
  );
}