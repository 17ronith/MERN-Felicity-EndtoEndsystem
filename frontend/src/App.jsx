import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5001";

const INTEREST_OPTIONS = [
  { value: "ai-ml", label: "AI / ML" },
  { value: "data-science", label: "Data Science" },
  { value: "web-dev", label: "Web Development" },
  { value: "mobile-dev", label: "Mobile Development" },
  { value: "cybersecurity", label: "Cybersecurity" },
  { value: "entertainment", label: "Entertainment" },
  { value: "design-ux", label: "Design & UX" },
  { value: "robotics", label: "Robotics" },
  { value: "electronics-iot", label: "Electronics & IoT" },
  { value: "gaming-esports", label: "Gaming & Esports" },
  { value: "music", label: "Music" },
  { value: "dance", label: "Dance" },
  { value: "photography", label: "Photography" },
  { value: "sports-fitness", label: "Sports & Fitness" },
  { value: "entrepreneurship", label: "Entrepreneurship" },
];

const defaultRegisterForm = {
  email: "",
  password: "",
  firstName: "",
  lastName: "",
  participantType: "IIIT",
  collegeName: "",
  contactNumber: "",
};

function App() {
  const [health, setHealth] = useState({ status: "idle", message: "" });
  const [events, setEvents] = useState([]);
  const [eventsStatus, setEventsStatus] = useState("idle");
  const [authStatus, setAuthStatus] = useState("");
  const [registerStatus, setRegisterStatus] = useState("");
  const [registerForm, setRegisterForm] = useState(defaultRegisterForm);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [authView, setAuthView] = useState("login");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStatus, setForgotStatus] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirm, setResetConfirm] = useState("");
  const [resetStatus, setResetStatus] = useState("");
  const [feedbackDrafts, setFeedbackDrafts] = useState({});
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const [organizerFeedback, setOrganizerFeedback] = useState([]);
  const [organizerFeedbackFilter, setOrganizerFeedbackFilter] = useState("");
  const [organizerFeedbackSummary, setOrganizerFeedbackSummary] = useState(null);
  const [organizerFeedbackStatus, setOrganizerFeedbackStatus] = useState("");
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });
  const [registrations, setRegistrations] = useState([]);
  const [registrationStatus, setRegistrationStatus] = useState("");
  const [eventInputs, setEventInputs] = useState({});
  const [eventFormValues, setEventFormValues] = useState({});
  const [organizerEventId, setOrganizerEventId] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [participantsAll, setParticipantsAll] = useState([]);
  const [participantStatus, setParticipantStatus] = useState("");
  const [orders, setOrders] = useState([]);
  const [stockUpdate, setStockUpdate] = useState({
    itemName: "",
    size: "",
    color: "",
    quantityChange: "",
    newStock: "",
  });
  const [scanInput, setScanInput] = useState("");
  const [scanStatus, setScanStatus] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [manualTicketId, setManualTicketId] = useState("");
  const [manualAttendanceStatus, setManualAttendanceStatus] = useState("attended");
  const [manualAttendanceNote, setManualAttendanceNote] = useState("");
  const videoRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const scanFrameRef = useRef(null);
  const [organizerStatus, setOrganizerStatus] = useState("");
  const [organizerTab, setOrganizerTab] = useState("dashboard");
  const [organizerEvents, setOrganizerEvents] = useState([]);
  const [organizerEventSearch, setOrganizerEventSearch] = useState("");
  const [organizerSummary, setOrganizerSummary] = useState({
    total: 0,
    draft: 0,
    published: 0,
    ongoing: 0,
    closed: 0,
    completed: 0,
    revenue: 0,
    registrations: 0,
  });
  const [organizerParticipantSearch, setOrganizerParticipantSearch] = useState("");
  const [organizerParticipantStatus, setOrganizerParticipantStatus] = useState("");
  const [organizerProfileForm, setOrganizerProfileForm] = useState({
    organizerName: "",
    category: "",
    description: "",
    contactEmail: "",
    contactNumber: "",
    discordWebhookUrl: "",
  });
  const [organizerProfileStatus, setOrganizerProfileStatus] = useState("");
  const [adminStatus, setAdminStatus] = useState("");
  const [adminTab, setAdminTab] = useState("dashboard");
  const [adminOrganizers, setAdminOrganizers] = useState([]);
  const [adminSearch, setAdminSearch] = useState("");
  const [adminStatusFilter, setAdminStatusFilter] = useState("all");
  const [newOrganizer, setNewOrganizer] = useState({
    organizerName: "",
    category: "",
    description: "",
    contactEmail: "",
  });
  const [credentials, setCredentials] = useState(null);
  const [createEventForm, setCreateEventForm] = useState({
    title: "",
    description: "",
    location: "",
    type: "normal",
    eligibility: "all",
    teamEnabled: false,
    teamMinSize: "1",
    teamMaxSize: "1",
    registrationDeadline: "",
    registrationLimit: "",
    registrationFee: "",
    tags: "",
    registrationFormText: "",
    purchaseLimitPerParticipant: "",
    startDate: "",
    endDate: "",
  });
  const [createEventStatus, setCreateEventStatus] = useState("");
  const [formFields, setFormFields] = useState([
    { label: "Team Name", fieldType: "text", required: true, options: [] },
  ]);
  const [merchItems, setMerchItems] = useState([
    {
      name: "",
      stock: "",
      variants: [{ size: "", color: "", price: "", stock: "" }],
    },
  ]);
  const [optionDrafts, setOptionDrafts] = useState({});
  const [publishEventId, setPublishEventId] = useState("");
  const [publishStatus, setPublishStatus] = useState("");
  const [eventEditForm, setEventEditForm] = useState({
    description: "",
    registrationDeadline: "",
    registrationLimit: "",
    tags: "",
  });
  const [resetReason, setResetReason] = useState("");
  const [resetRequestStatus, setResetRequestStatus] = useState("");
  const [resetRequests, setResetRequests] = useState([]);
  const [adminResetStatus, setAdminResetStatus] = useState("");
  const [adminResetComment, setAdminResetComment] = useState("");
  const [resetCredentials, setResetCredentials] = useState(null);
  const [participantTab, setParticipantTab] = useState("dashboard");
  const [myEventsTab, setMyEventsTab] = useState("upcoming");
  const [teams, setTeams] = useState([]);
  const [teamStatus, setTeamStatus] = useState("");
  const [teamForm, setTeamForm] = useState({ eventId: "", name: "", size: 1 });
  const [teamFormDrafts, setTeamFormDrafts] = useState({});
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [teamInvites, setTeamInvites] = useState([]);
  const [myInvites, setMyInvites] = useState([]);
  const [teamInviteInfo, setTeamInviteInfo] = useState({});
  const [inviteEmails, setInviteEmails] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [teamMessages, setTeamMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatAttachment, setChatAttachment] = useState("");
  const [chatStatus, setChatStatus] = useState("");
  const [typingUsers, setTypingUsers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const typingTimeoutRef = useRef(null);
  const socketRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterEligibility, setFilterEligibility] = useState("all");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [filterFollowedOnly, setFilterFollowedOnly] = useState(false);
  const [eventDetailId, setEventDetailId] = useState("");
  const [selectedOrganizerId, setSelectedOrganizerId] = useState("");
  const [selectedTicketId, setSelectedTicketId] = useState("");
  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    contactNumber: "",
    collegeName: "",
    interests: "",
    followedOrganizers: "",
  });
  const [profileStatus, setProfileStatus] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordStatus, setPasswordStatus] = useState("");
  const [userPreferences, setUserPreferences] = useState({
    interests: [],
    followedOrganizers: [],
  });
  const [organizers, setOrganizers] = useState([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [tagSelections, setTagSelections] = useState([]);
  const [onboardingStatus, setOnboardingStatus] = useState("");
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  const headers = useMemo(() => {
    const base = { "Content-Type": "application/json" };
    if (token) {
      return { ...base, Authorization: `Bearer ${token}` };
    }
    return base;
  }, [token]);

  useEffect(() => {
    const checkHealth = async () => {
      setHealth({ status: "loading", message: "" });
      try {
        const res = await fetch(`${API_BASE}/api/health`);
        const data = await res.json();
        setHealth({ status: "ok", message: data.status || "ok" });
      } catch (error) {
        setHealth({ status: "error", message: "Backend not reachable" });
      }
    };

    checkHealth();
  }, []);

  useEffect(() => {
    const loadEvents = async () => {
      setEventsStatus("loading");
      try {
        const res = await fetch(`${API_BASE}/api/events`);
        const data = await res.json();
        setEvents(Array.isArray(data) ? data : []);
        setEventsStatus("ok");
      } catch (error) {
        setEventsStatus("error");
      }
    };

    loadEvents();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const invite = params.get("teamInvite");
    if (invite) {
      setJoinCode(invite);
      setParticipantTab("teams");
    }
    const resetTokenParam = params.get("resetToken");
    if (resetTokenParam) {
      setResetToken(resetTokenParam);
      setAuthView("reset");
    }
  }, []);
  const loadMe = async (authToken = token, roleOverride) => {
    if (!authToken) {
      return;
    }
    try {
      const authHeaders = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      };
      const res = await fetch(`${API_BASE}/api/users/me`, { headers: authHeaders });
      const data = await res.json();
      if (!res.ok) {
        return;
      }
      const current = data.user || {};
      setUser((prev) => {
        if (!prev) {
          return prev;
        }
        const next = { ...prev, ...current };
        const prevId = prev.id || prev._id;
        const nextId = next.id || next._id;
        const same =
          prevId === nextId &&
          prev.email === next.email &&
          prev.role === next.role &&
          prev.firstName === next.firstName &&
          prev.lastName === next.lastName;
        return same ? prev : next;
      });
      setProfileForm((prev) => ({
        ...prev,
        firstName: current.firstName || "",
        lastName: current.lastName || "",
        contactNumber: current.contactNumber || "",
        collegeName: current.collegeName || "",
      }));
      const allowedValues = INTEREST_OPTIONS.map((option) => option.value);
      setUserPreferences({
        interests: (current.interests || []).filter((value) => allowedValues.includes(value)),
        followedOrganizers: current.followedOrganizers || [],
      });
      const role = roleOverride || current.role || user?.role;
      if (role === "participant") {
        const needsOnboarding =
          (current.interests || []).length === 0 &&
          (current.followedOrganizers || []).length === 0;
        setShowOnboarding(needsOnboarding);
      } else if (role === "organizer") {
        setOrganizerProfileForm((prev) => ({
          ...prev,
          organizerName: current.organizerName || "",
          category: current.category || "",
          description: current.description || "",
          contactEmail: current.contactEmail || "",
          contactNumber: current.contactNumber || "",
          discordWebhookUrl: current.discordWebhookUrl || "",
        }));
        setShowOnboarding(false);
      } else {
        setShowOnboarding(false);
      }
    } catch (error) {
      if ((roleOverride || user?.role) === "participant") {
        setShowOnboarding(true);
      }
    }
  };

  useEffect(() => {
    if (!user) {
      return;
    }
    loadMe();
  }, [user, token]);

  useEffect(() => {
    const loadOrganizers = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/users/organizers`);
        const data = await res.json();
        if (!res.ok) {
          return;
        }
        setOrganizers(data.organizers || []);
      } catch (error) {
        return;
      }
    };

    loadOrganizers();
  }, []);

  const loadOrganizerEvents = async () => {
    if (user?.role !== "organizer") {
      return;
    }
    setOrganizerStatus("Loading your events...");
    try {
      const res = await fetch(`${API_BASE}/api/events/organizer/mine`, { headers });
      const data = await res.json();
      if (!res.ok) {
        setOrganizerStatus(data.message || "Failed to load events");
        return;
      }
      const list = Array.isArray(data.events) ? data.events : [];
      setOrganizerEvents(list);
      const summary = list.reduce(
        (acc, event) => {
          acc.total += 1;
          acc[event.status] = (acc[event.status] || 0) + 1;
          return acc;
        },
        {
          total: 0,
          draft: 0,
          published: 0,
          ongoing: 0,
          closed: 0,
          completed: 0,
          revenue: 0,
          registrations: 0,
        }
      );

      const completed = list.filter((event) => event.status === "completed");
      if (completed.length > 0) {
        const analyticsResults = await Promise.all(
          completed.map(async (event) => {
            const response = await fetch(`${API_BASE}/api/events/${event._id}/analytics`, {
              headers,
            });
            const payload = await response.json();
            if (!response.ok) {
              return null;
            }
            return payload;
          })
        );
        analyticsResults.filter(Boolean).forEach((payload) => {
          summary.revenue += Number(payload.revenue || 0);
          summary.registrations += Number(payload.totalRegistrations || 0);
        });
      }

      setOrganizerSummary(summary);
      setOrganizerStatus("");
    } catch (error) {
      setOrganizerStatus("Failed to load events");
    }
  };

  useEffect(() => {
    if (user?.role === "participant" && participantTab === "dashboard") {
      loadMyRegistrations();
    }
  }, [participantTab, user, headers]);

  useEffect(() => {
    if (user?.role === "organizer") {
      loadOrganizerEvents();
    }
  }, [user, headers]);

  useEffect(() => {
    return () => {
      stopCameraScan();
    };
  }, []);

  useEffect(() => {
    stopCameraScan();
    setScanStatus("");
    setScanInput("");
    setScanResult(null);
  }, [organizerEventId]);

  useEffect(() => {
    if (user?.role !== "organizer" || !organizerEventId) {
      return;
    }
    loadParticipantsAll();
    loadParticipants("", "");
  }, [user, organizerEventId]);

  const loadAdminOverview = async () => {
    await Promise.all([loadOrganizers(), loadResetRequests()]);
  };

  useEffect(() => {
    if (user?.role !== "admin") {
      return;
    }
    if (adminTab === "dashboard") {
      loadAdminOverview();
    }
    if (adminTab === "manage") {
      loadOrganizers();
    }
    if (adminTab === "resets") {
      loadResetRequests();
    }
  }, [user, adminTab]);

  useEffect(() => {
    if (user?.role !== "participant" || !token) {
      return;
    }
    const socket = io(API_BASE, {
      auth: { token },
    });
    socketRef.current = socket;

    socket.on("team:message", (message) => {
      if (message?.team !== selectedTeamId) {
        return;
      }
      setTeamMessages((prev) => [...prev, message]);
    });

    socket.on("team:presence", (users) => {
      setOnlineUsers(Array.isArray(users) ? users : []);
    });

    socket.on("team:typing", (payload) => {
      if (!payload?.userId) {
        return;
      }
      setTypingUsers((prev) => {
        const filtered = prev.filter((entry) => entry.userId !== payload.userId);
        if (!payload.isTyping) {
          return filtered;
        }
        return [...filtered, payload];
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [user, token, selectedTeamId]);

  useEffect(() => {
    if (user?.role === "participant" && participantTab === "teams") {
      loadMyTeams();
      loadMyInvites();
    }
  }, [participantTab, user]);

  useEffect(() => {
    if (!selectedTeamId) {
      return;
    }
    loadTeamMessages(selectedTeamId);
    if (socketRef.current?.connected) {
      socketRef.current.emit("team:join", { teamId: selectedTeamId });
    }
  }, [selectedTeamId]);

  const handleRegisterChange = (event) => {
    const { name, value } = event.target;
    setRegisterForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleLoginChange = (event) => {
    const { name, value } = event.target;
    setLoginForm((prev) => ({ ...prev, [name]: value }));
  };

  const updateEventInput = (eventId, field, value) => {
    setEventInputs((prev) => ({
      ...prev,
      [eventId]: {
        formDataText: "",
        merch: { itemName: "", size: "", color: "", quantity: "1" },
        ...prev[eventId],
        [field]: value,
      },
    }));
  };

  const updateEventFormValue = (eventId, label, value, fieldType) => {
    setEventFormValues((prev) => {
      const current = prev[eventId]?.[label];
      if (fieldType === "checkbox" && value && typeof value === "object") {
        const selected = new Set(Array.isArray(current) ? current : []);
        if (value.checked) {
          selected.add(value.option);
        } else {
          selected.delete(value.option);
        }
        return {
          ...prev,
          [eventId]: {
            ...prev[eventId],
            [label]: Array.from(selected),
          },
        };
      }
      return {
        ...prev,
        [eventId]: {
          ...prev[eventId],
          [label]: fieldType === "checkbox" ? Boolean(value) : value,
        },
      };
    });
  };

  const updateEventMerch = (eventId, field, value) => {
    setEventInputs((prev) => ({
      ...prev,
      [eventId]: {
        ...prev[eventId],
        merch: {
          itemName: prev[eventId]?.merch?.itemName || "",
          size: prev[eventId]?.merch?.size || "",
          color: prev[eventId]?.merch?.color || "",
          quantity: prev[eventId]?.merch?.quantity || "1",
          ...prev[eventId]?.merch,
          ...(field === "itemName"
            ? { itemName: value, size: "", color: "" }
            : { [field]: value }),
        },
      },
    }));
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setRegisterStatus("Registering...");

    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...registerForm,
          role: "participant",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegisterStatus(data.message || "Registration failed");
        return;
      }
      setRegisterStatus("Registered successfully. You can log in now.");
      setRegisterForm(defaultRegisterForm);
    } catch (error) {
      setRegisterStatus("Registration failed");
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthStatus("Signing in...");

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers,
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthStatus(data.message || "Login failed");
        return;
      }
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setAuthStatus("Login successful");
      if (data.user?.role === "participant") {
        setShowOnboarding(true);
        loadMe(data.token, data.user.role);
      }
    } catch (error) {
      setAuthStatus("Login failed");
    }
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();
    setForgotStatus("Sending reset link...");
    try {
      const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setForgotStatus(data.message || "Failed to send reset link");
        return;
      }
      setForgotStatus("If the account exists, a reset link was sent.");
    } catch (error) {
      setForgotStatus("Failed to send reset link");
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    if (!resetToken) {
      setResetStatus("Reset token is missing");
      return;
    }
    if (resetPassword !== resetConfirm) {
      setResetStatus("Passwords do not match");
      return;
    }
    setResetStatus("Updating password...");
    try {
      const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          token: resetToken,
          newPassword: resetPassword,
          confirmPassword: resetConfirm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetStatus(data.message || "Failed to reset password");
        return;
      }
      setResetStatus("Password updated. You can log in now.");
      setAuthView("login");
      setResetToken("");
      setResetPassword("");
      setResetConfirm("");
    } catch (error) {
      setResetStatus("Failed to reset password");
    }
  };

  const handleProfileNav = () => {
    if (!user) {
      return;
    }
    if (user.role === "participant") {
      setParticipantTab("profile");
      return;
    }
    setShowAccountMenu((prev) => !prev);
  };

  const handleLogout = () => {
    setToken("");
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setRegistrations([]);
    setShowAccountMenu(false);
  };

  const updateFeedbackDraft = (eventId, field, value) => {
    setFeedbackDrafts((prev) => ({
      ...prev,
      [eventId]: {
        rating: prev[eventId]?.rating || "",
        comment: prev[eventId]?.comment || "",
        ...prev[eventId],
        [field]: value,
      },
    }));
  };

  const submitFeedback = async (eventId) => {
    if (!eventId) {
      return;
    }
    const draft = feedbackDrafts[eventId] || {};
    const ratingValue = Number(draft.rating);
    if (!ratingValue || ratingValue < 1 || ratingValue > 5) {
      setFeedbackStatus("Select a rating between 1 and 5");
      return;
    }
    setFeedbackStatus("Submitting feedback...");
    try {
      const res = await fetch(`${API_BASE}/api/events/${eventId}/feedback`, {
        method: "POST",
        headers,
        body: JSON.stringify({ rating: ratingValue, comment: draft.comment || "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackStatus(data.message || "Feedback submission failed");
        return;
      }
      setFeedbackStatus("Feedback submitted");
      setFeedbackDrafts((prev) => ({
        ...prev,
        [eventId]: { rating: "", comment: "" },
      }));
    } catch (error) {
      setFeedbackStatus("Feedback submission failed");
    }
  };

  const handleRegisterEvent = async (eventItem) => {
    setRegistrationStatus(
      eventItem.type === "merchandise"
        ? "Processing purchase..."
        : "Registering for event..."
    );
    try {
      const input = eventInputs[eventItem._id] || {};
      const payload = {};

      if (eventItem.type === "normal") {
        const values = eventFormValues[eventItem._id] || {};
        payload.formData = values;
      }

      if (eventItem.type === "merchandise") {
        const quantity = Number(input.merch?.quantity || 1);
        const price = getMerchPriceForSelection(eventItem, eventItem._id);
        payload.merchandiseSelection = {
          itemName: input.merch?.itemName || "",
          size: input.merch?.size || "",
          color: input.merch?.color || "",
          ...(price !== null && price !== undefined ? { price } : {}),
          quantity,
        };
      }

      const res = await fetch(`${API_BASE}/api/registrations/${eventItem._id}`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegistrationStatus(data.message || "Registration failed");
        return;
      }
      setRegistrationStatus(
        eventItem.type === "merchandise"
          ? `Purchase completed. Ticket: ${data.ticketId}`
          : `Registered. Ticket: ${data.ticketId}`
      );
      if (eventItem.type === "merchandise") {
        const { itemName, size, color, quantity } = payload.merchandiseSelection || {};
        if (itemName && quantity) {
          setEvents((prev) =>
            prev.map((event) => {
              if (event._id !== eventItem._id) {
                return event;
              }
              const items = Array.isArray(event.merchandiseItems)
                ? event.merchandiseItems.map((item) => ({ ...item }))
                : [];
              const item = items.find((entry) => entry.name === itemName);
              if (!item) {
                return event;
              }
              if (Array.isArray(item.variants) && item.variants.length > 0) {
                item.variants = item.variants.map((variant) => {
                  if (variant.size === size && variant.color === color) {
                    const nextStock = Number(variant.stock || 0) - Number(quantity);
                    return { ...variant, stock: Math.max(0, nextStock) };
                  }
                  return variant;
                });
              } else if (item.stock !== undefined && item.stock !== null) {
                const nextStock = Number(item.stock || 0) - Number(quantity);
                item.stock = Math.max(0, nextStock);
              }
              return { ...event, merchandiseItems: items };
            })
          );
        }
      }
    } catch (error) {
      setRegistrationStatus("Registration failed");
    }
  };

  const loadMyRegistrations = async () => {
    setRegistrationStatus("Loading registrations...");
    try {
      const res = await fetch(`${API_BASE}/api/registrations/my`, { headers });
      const data = await res.json();
      if (!res.ok) {
        setRegistrationStatus(data.message || "Failed to load registrations");
        return;
      }
      setRegistrations(Array.isArray(data) ? data : []);
      setRegistrationStatus("");
    } catch (error) {
      setRegistrationStatus("Failed to load registrations");
    }
  };

  const loadMyTeams = async () => {
    setTeamStatus("Loading teams...");
    try {
      const res = await fetch(`${API_BASE}/api/teams/my`, { headers });
      const data = await res.json();
      if (!res.ok) {
        setTeamStatus(data.message || "Failed to load teams");
        return;
      }
      setTeams(data.teams || []);
      setTeamStatus("");
    } catch (error) {
      setTeamStatus("Failed to load teams");
    }
  };

  const loadMyInvites = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/teams/invites`, { headers });
      const data = await res.json();
      if (!res.ok) {
        return;
      }
      setMyInvites(Array.isArray(data.invites) ? data.invites : []);
    } catch (error) {
      return;
    }
  };

  const updateTeamDraft = (eventId, field, value) => {
    setTeamFormDrafts((prev) => ({
      ...prev,
      [eventId]: {
        name: prev[eventId]?.name || "",
        size: prev[eventId]?.size || 1,
        ...prev[eventId],
        [field]: value,
      },
    }));
  };

  const createTeam = async (event) => {
    const eventId = event?._id;
    if (!eventId) {
      setTeamStatus("Select an event for team registration");
      return;
    }
    const draft = teamFormDrafts[eventId] || {};
    if (!draft.name) {
      setTeamStatus("Team name is required");
      return;
    }
    setTeamStatus("Creating team...");
    try {
      const payload = {
        eventId,
        name: draft.name,
        size: Number(draft.size || event?.teamSettings?.minSize || 1),
        formData: eventFormValues[eventId] || {},
      };
      const res = await fetch(`${API_BASE}/api/teams`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setTeamStatus(data.message || "Team creation failed");
        return;
      }
      const inviteCode = data.inviteCode || data.team?.inviteCode || "";
      const inviteLink =
        inviteCode && typeof window !== "undefined"
          ? `${window.location.origin}/?teamInvite=${inviteCode}`
          : "";
      setTeamInviteInfo((prev) => ({
        ...prev,
        [eventId]: { code: inviteCode, link: inviteLink },
      }));
      setTeamStatus(inviteCode ? `Team created. Invite code: ${inviteCode}` : "Team created");
      setTeamFormDrafts((prev) => ({
        ...prev,
        [eventId]: { name: "", size: draft.size || 1 },
      }));
      await loadMyTeams();
      await loadMyInvites();
      if (data.team?._id) {
        selectTeam(data.team._id);
      }
    } catch (error) {
      setTeamStatus("Team creation failed");
    }
  };

  const joinTeam = async (overrideCode) => {
    const code = typeof overrideCode === "string" ? overrideCode.trim() : joinCode.trim();
    if (!code) {
      setTeamStatus("Invite code is required");
      return;
    }
    setTeamStatus("Joining team...");
    try {
      const res = await fetch(`${API_BASE}/api/teams/join`, {
        method: "POST",
        headers,
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTeamStatus(data.message || "Join failed");
        return;
      }
      setTeamStatus("Joined team");
      setJoinCode("");
      await loadMyTeams();
      await loadMyInvites();
      if (data.team?._id) {
        selectTeam(data.team._id);
      }
    } catch (error) {
      setTeamStatus("Join failed");
    }
  };

  const selectTeam = async (teamId) => {
    setSelectedTeamId(teamId);
    setTeamInvites([]);
    setTeamMessages([]);
    setChatStatus("");
    setTypingUsers([]);
    setOnlineUsers([]);
    if (!teamId) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/teams/${teamId}`, { headers });
      const data = await res.json();
      if (res.ok && data.team) {
        setTeams((prev) => prev.map((team) => (team._id === data.team._id ? data.team : team)));
        setTeamInvites(data.invites || []);
      }
    } catch (error) {
      return;
    }
  };

  const createInvites = async () => {
    const targetId = selectedTeamId;
    if (!targetId) {
      setTeamStatus("Select a team first");
      return;
    }
    const emails = inviteEmails
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (emails.length === 0) {
      setTeamStatus("Add at least one email");
      return;
    }
    setTeamStatus("Sending invites...");
    try {
      const res = await fetch(`${API_BASE}/api/teams/${targetId}/invites`, {
        method: "POST",
        headers,
        body: JSON.stringify({ emails }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTeamStatus(data.message || "Invite failed");
        return;
      }
      setTeamStatus("Invites sent");
      setInviteEmails("");
      setTeamInvites((prev) => [...data.invites, ...prev]);
    } catch (error) {
      setTeamStatus("Invite failed");
    }
  };

  const loadTeamMessages = async (teamId) => {
    if (!teamId) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/teams/${teamId}/messages`, { headers });
      const data = await res.json();
      if (!res.ok) {
        return;
      }
      setTeamMessages(data.messages || []);
    } catch (error) {
      return;
    }
  };

  const sendTeamMessage = async () => {
    if (!selectedTeamId) {
      return;
    }
    const content = chatInput.trim();
    const attachmentUrl = chatAttachment.trim();
    if (!content && !attachmentUrl) {
      return;
    }
    setChatStatus("");
    const payload = {
      teamId: selectedTeamId,
      content,
      attachment: attachmentUrl
        ? { type: "link", url: attachmentUrl, name: attachmentUrl }
        : undefined,
    };

    if (socketRef.current?.connected) {
      socketRef.current.emit("team:message", payload);
    } else {
      try {
        const res = await fetch(`${API_BASE}/api/teams/${selectedTeamId}/messages`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          setChatStatus(data.message || "Message failed");
          return;
        }
        if (data.message) {
          setTeamMessages((prev) => [...prev, data.message]);
        }
      } catch (error) {
        setChatStatus("Message failed");
        return;
      }
    }

    setChatInput("");
    setChatAttachment("");
  };

  const notifyTyping = (value) => {
    if (!selectedTeamId || !socketRef.current?.connected) {
      return;
    }
    socketRef.current.emit("team:typing", { teamId: selectedTeamId, isTyping: value });
  };

  const loadAnalytics = async () => {
    setOrganizerStatus("Loading analytics...");
    try {
      const res = await fetch(`${API_BASE}/api/events/${organizerEventId}/analytics`, {
        headers,
      });
      const data = await res.json();
      if (!res.ok) {
        setOrganizerStatus(data.message || "Failed to load analytics");
        return;
      }
      setAnalytics(data);
      setOrganizerStatus("");
    } catch (error) {
      setOrganizerStatus("Failed to load analytics");
    }
  };

  const loadOrganizerFeedback = async (eventId = organizerEventId, ratingOverride) => {
    if (!eventId) {
      return;
    }
    setOrganizerFeedbackStatus("Loading feedback...");
    try {
      const params = new URLSearchParams();
      const filterValue =
        ratingOverride !== undefined ? ratingOverride : organizerFeedbackFilter;
      if (filterValue) {
        params.append("rating", filterValue);
      }
      const suffix = params.toString() ? `?${params.toString()}` : "";
      const res = await fetch(`${API_BASE}/api/events/${eventId}/feedback${suffix}`, {
        headers,
      });
      const data = await res.json();
      if (!res.ok) {
        setOrganizerFeedbackStatus(data.message || "Failed to load feedback");
        return;
      }
      setOrganizerFeedback(data.feedback || []);
      setOrganizerFeedbackSummary(data.summary || null);
      setOrganizerFeedbackStatus("");
    } catch (error) {
      setOrganizerFeedbackStatus("Failed to load feedback");
    }
  };

  const loadParticipants = async (overrideSearch, overrideStatus) => {
    setParticipantStatus("Loading participants...");
    try {
      const params = new URLSearchParams();
      const statusFilter =
        overrideStatus !== undefined ? overrideStatus : organizerParticipantStatus;
      const searchFilter =
        overrideSearch !== undefined ? overrideSearch : organizerParticipantSearch;
      if (statusFilter) {
        params.append("status", statusFilter);
      }
      if (searchFilter) {
        params.append("search", searchFilter);
      }
      const suffix = params.toString() ? `?${params.toString()}` : "";
      const res = await fetch(
        `${API_BASE}/api/events/${organizerEventId}/participants${suffix}`,
        { headers }
      );
      const data = await res.json();
      if (!res.ok) {
        setParticipantStatus(data.message || "Failed to load participants");
        return;
      }
      setParticipants(data.participants || []);
      setParticipantStatus("");
    } catch (error) {
      setParticipantStatus("Failed to load participants");
    }
  };

  const loadParticipantsAll = async () => {
    try {
      const res = await fetch(
        `${API_BASE}/api/events/${organizerEventId}/participants`,
        { headers }
      );
      const data = await res.json();
      if (!res.ok) {
        return;
      }
      setParticipantsAll(data.participants || []);
    } catch (error) {
      return;
    }
  };

  const exportParticipants = async () => {
    setParticipantStatus("Exporting CSV...");
    try {
      const res = await fetch(
        `${API_BASE}/api/events/${organizerEventId}/participants/export`,
        { headers }
      );
      if (!res.ok) {
        const data = await res.json();
        setParticipantStatus(data.message || "Export failed");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `event-${organizerEventId}-participants.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setParticipantStatus("");
    } catch (error) {
      setParticipantStatus("Export failed");
    }
  };

  const exportAttendance = async () => {
    setParticipantStatus("Exporting attendance...");
    try {
      const res = await fetch(
        `${API_BASE}/api/events/${organizerEventId}/attendance/export`,
        { headers }
      );
      if (!res.ok) {
        const data = await res.json();
        setParticipantStatus(data.message || "Export failed");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `event-${organizerEventId}-attendance.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setParticipantStatus("");
    } catch (error) {
      setParticipantStatus("Export failed");
    }
  };

  const loadOrders = async () => {
    setOrganizerStatus("Loading orders...");
    try {
      const res = await fetch(`${API_BASE}/api/events/${organizerEventId}/orders`, {
        headers,
      });
      const data = await res.json();
      if (!res.ok) {
        setOrganizerStatus(data.message || "Failed to load orders");
        return;
      }
      setOrders(data.orders || []);
      setOrganizerStatus("");
    } catch (error) {
      setOrganizerStatus("Failed to load orders");
    }
  };

  const updateStock = async (event) => {
    event.preventDefault();
    setOrganizerStatus("Updating stock...");
    try {
      const payload = {
        itemName: stockUpdate.itemName,
        size: stockUpdate.size || undefined,
        color: stockUpdate.color || undefined,
      };

      if (stockUpdate.newStock !== "") {
        payload.newStock = Number(stockUpdate.newStock);
      } else if (stockUpdate.quantityChange !== "") {
        payload.quantityChange = Number(stockUpdate.quantityChange);
      }

      const res = await fetch(
        `${API_BASE}/api/events/${organizerEventId}/merchandise/stock`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setOrganizerStatus(data.message || "Stock update failed");
        return;
      }
      setOrganizerStatus("Stock updated");
    } catch (error) {
      setOrganizerStatus("Stock update failed");
    }
  };

  const handleNewOrganizerChange = (event) => {
    const { name, value } = event.target;
    setNewOrganizer((prev) => ({ ...prev, [name]: value }));
  };

  const createOrganizer = async (event) => {
    event.preventDefault();
    setAdminStatus("Creating organizer...");
    setCredentials(null);

    try {
      const res = await fetch(`${API_BASE}/api/admin/organizers`, {
        method: "POST",
        headers,
        body: JSON.stringify(newOrganizer),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminStatus(data.message || "Organizer creation failed");
        return;
      }
      setAdminStatus("Organizer created");
      setCredentials(data.credentials || null);
      setNewOrganizer({
        organizerName: "",
        category: "",
        description: "",
        contactEmail: "",
      });
    } catch (error) {
      setAdminStatus("Organizer creation failed");
    }
  };

  const loadOrganizers = async () => {
    setAdminStatus("Loading organizers...");
    try {
      const res = await fetch(`${API_BASE}/api/admin/organizers`, { headers });
      const data = await res.json();
      if (!res.ok) {
        setAdminStatus(data.message || "Failed to load organizers");
        return;
      }
      setAdminOrganizers(data.organizers || []);
      setAdminStatus("");
    } catch (error) {
      setAdminStatus("Failed to load organizers");
    }
  };

  const toggleOrganizer = async (id, isActive) => {
    setAdminStatus("Updating organizer...");
    try {
      const res = await fetch(`${API_BASE}/api/admin/organizers/${id}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ isActive: !isActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminStatus(data.message || "Update failed");
        return;
      }
      setAdminStatus("Organizer updated");
      loadOrganizers();
    } catch (error) {
      setAdminStatus("Update failed");
    }
  };

  const resetOrganizerPassword = async (id) => {
    setAdminStatus("Resetting password...");
    setCredentials(null);
    try {
      const res = await fetch(`${API_BASE}/api/admin/organizers/${id}/reset-password`, {
        method: "POST",
        headers,
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminStatus(data.message || "Reset failed");
        return;
      }
      setAdminStatus("Password reset");
      setCredentials(data.credentials || null);
    } catch (error) {
      setAdminStatus("Reset failed");
    }
  };

  const deleteOrganizer = async (id) => {
    setAdminStatus("Deleting organizer...");
    try {
      const res = await fetch(`${API_BASE}/api/admin/organizers/${id}`, {
        method: "DELETE",
        headers,
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminStatus(data.message || "Delete failed");
        return;
      }
      setAdminStatus("Organizer deleted");
      loadOrganizers();
    } catch (error) {
      setAdminStatus("Delete failed");
    }
  };

  const handleCreateEventChange = (event) => {
    const { name, value, type, checked } = event.target;
    setCreateEventForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  useEffect(() => {
    const mapped = formFields.map((field, index) => {
      const options = Array.isArray(field.options)
        ? field.options.map((item) => String(item).trim()).filter(Boolean)
        : [];

      return {
        label: field.label,
        fieldType: field.fieldType,
        required: field.required,
        order: index + 1,
        ...(options.length > 0 ? { options } : {}),
      };
    });

    setCreateEventForm((prev) => ({
      ...prev,
      registrationFormText: JSON.stringify(mapped, null, 2),
    }));
  }, [formFields]);

  const createEvent = async (event) => {
    event.preventDefault();
    setCreateEventStatus("Creating event...");

    let registrationForm = undefined;
    let merchandiseItems = undefined;

    if (createEventForm.type === "normal") {
      registrationForm = formFields.map((field, index) => {
        const options = Array.isArray(field.options)
          ? field.options.map((item) => String(item).trim()).filter(Boolean)
          : [];
        return {
          label: field.label,
          fieldType: field.fieldType,
          required: field.required,
          order: index + 1,
          ...(options.length > 0 ? { options } : {}),
        };
      });
    }

    if (createEventForm.type === "merchandise") {
      const normalized = merchItems
        .map((item) => {
          const name = String(item.name || "").trim();
          if (!name) {
            return null;
          }
          const stockValue =
            item.stock !== "" && item.stock !== null && item.stock !== undefined
              ? Number(item.stock)
              : undefined;
          const variants = (Array.isArray(item.variants) ? item.variants : [])
            .map((variant) => {
              const size = String(variant.size || "").trim();
              const color = String(variant.color || "").trim();
              const price =
                variant.price !== "" && variant.price !== null && variant.price !== undefined
                  ? Number(variant.price)
                  : undefined;
              const stock =
                variant.stock !== "" && variant.stock !== null && variant.stock !== undefined
                  ? Number(variant.stock)
                  : undefined;
              if (!size && !color && price === undefined && stock === undefined) {
                return null;
              }
              return {
                ...(size ? { size } : {}),
                ...(color ? { color } : {}),
                ...(price !== undefined ? { price } : {}),
                ...(stock !== undefined ? { stock } : {}),
              };
            })
            .filter(Boolean);

          if (variants.length > 0) {
            return { name, variants };
          }

          return {
            name,
            ...(stockValue !== undefined ? { stock: stockValue } : {}),
          };
        })
        .filter(Boolean);

      merchandiseItems = normalized.length > 0 ? normalized : undefined;
    }

    const tags = tagSelections.slice();

    const payload = {
      title: createEventForm.title,
      description: createEventForm.description,
      location: createEventForm.location,
      type: createEventForm.type,
      eligibility: createEventForm.eligibility,
      teamSettings: createEventForm.teamEnabled
        ? {
            enabled: true,
            minSize: Number(createEventForm.teamMinSize || 1),
            maxSize: Number(createEventForm.teamMaxSize || createEventForm.teamMinSize || 1),
          }
        : { enabled: false },
      registrationDeadline: createEventForm.registrationDeadline,
      registrationLimit: createEventForm.registrationLimit
        ? Number(createEventForm.registrationLimit)
        : 0,
      registrationFee: createEventForm.registrationFee
        ? Number(createEventForm.registrationFee)
        : 0,
      tags,
      registrationForm,
      merchandiseItems,
      purchaseLimitPerParticipant: createEventForm.purchaseLimitPerParticipant
        ? Number(createEventForm.purchaseLimitPerParticipant)
        : 0,
      startDate: createEventForm.startDate,
      endDate: createEventForm.endDate,
    };

    try {
      const res = await fetch(`${API_BASE}/api/events`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateEventStatus(data.message || "Event creation failed");
        return;
      }
      setCreateEventStatus(`Event created. ID: ${data.event._id}`);
      if (data.event?._id) {
        setOrganizerTab("dashboard");
        await loadOrganizerEvents();
        selectOrganizerEvent(data.event._id);
      }
      setCreateEventForm({
        title: "",
        description: "",
        location: "",
        type: "normal",
        eligibility: "all",
        teamEnabled: false,
        teamMinSize: "1",
        teamMaxSize: "1",
        registrationDeadline: "",
        registrationLimit: "",
        registrationFee: "",
        tags: "",
        registrationFormText: "",
        purchaseLimitPerParticipant: "",
        startDate: "",
        endDate: "",
      });
      setFormFields([{ label: "Team Name", fieldType: "text", required: true, options: [] }]);
      setTagSelections([]);
      setMerchItems([
        {
          name: "",
          stock: "",
          variants: [{ size: "", color: "", price: "", stock: "" }],
        },
      ]);
    } catch (error) {
      setCreateEventStatus("Event creation failed");
    }
  };

  const publishEvent = async (eventId) => {
    const targetId = eventId || publishEventId;
    if (!targetId) {
      setPublishStatus("Event ID is required");
      return;
    }
    setPublishStatus("Publishing event...");
    try {
      const res = await fetch(`${API_BASE}/api/events/${targetId}/publish`, {
        method: "PATCH",
        headers,
      });
      const data = await res.json();
      if (!res.ok) {
        setPublishStatus(data.message || "Publish failed");
        return;
      }
      setPublishStatus("Event published");
      loadOrganizerEvents();
    } catch (error) {
      setPublishStatus("Publish failed");
    }
  };

  const submitResetRequest = async (event) => {
    event.preventDefault();
    setResetRequestStatus("Submitting request...");
    try {
      const res = await fetch(`${API_BASE}/api/password-resets`, {
        method: "POST",
        headers,
        body: JSON.stringify({ reason: resetReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetRequestStatus(data.message || "Request failed");
        return;
      }
      setResetRequestStatus("Request submitted");
      setResetReason("");
    } catch (error) {
      setResetRequestStatus("Request failed");
    }
  };

  const loadResetRequests = async () => {
    setAdminResetStatus("Loading reset requests...");
    try {
      const res = await fetch(`${API_BASE}/api/admin/password-resets`, { headers });
      const data = await res.json();
      if (!res.ok) {
        setAdminResetStatus(data.message || "Failed to load requests");
        return;
      }
      setResetRequests(data.requests || []);
      setAdminResetStatus("");
    } catch (error) {
      setAdminResetStatus("Failed to load requests");
    }
  };

  const updateResetRequest = async (id, status) => {
    setAdminResetStatus("Updating request...");
    setCredentials(null);
    setResetCredentials(null);
    try {
      const res = await fetch(`${API_BASE}/api/admin/password-resets/${id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status, adminComment: adminResetComment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminResetStatus(data.message || "Update failed");
        return;
      }
      setAdminResetStatus("Request updated");
      if (data.credentials?.password) {
        setResetCredentials({ password: data.credentials.password });
      }
      loadResetRequests();
    } catch (error) {
      setAdminResetStatus("Update failed");
    }
  };


  const toggleInterest = (value) => {
    setUserPreferences((prev) => {
      const exists = prev.interests.includes(value);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((item) => item !== value)
          : [...prev.interests, value],
      };
    });
  };

  const toggleTag = (value) => {
    setTagSelections((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const normalizeFieldOptions = (field) => {
    const raw = Array.isArray(field?.options) ? field.options : [];
    return raw
      .map((option) => {
        if (typeof option === "string") {
          return option.trim();
        }
        if (option && typeof option === "object") {
          return String(option.label || option.value || option.name || "").trim();
        }
        return String(option || "").trim();
      })
      .filter(Boolean);
  };

  const normalizeOrganizerId = (entry) => {
    if (!entry) {
      return "";
    }
    if (typeof entry === "string") {
      return entry;
    }
    if (typeof entry === "object" && entry._id) {
      return String(entry._id);
    }
    return String(entry);
  };

  const updateOptionDraft = (index, value) => {
    setOptionDrafts((prev) => ({ ...prev, [index]: value }));
  };

  const addFieldOption = (index) => {
    const draft = (optionDrafts[index] || "").trim();
    if (!draft) {
      return;
    }
    setFormFields((prev) => {
      const updated = [...prev];
      const current = Array.isArray(updated[index].options) ? updated[index].options : [];
      if (!current.includes(draft)) {
        updated[index] = {
          ...updated[index],
          options: [...current, draft],
        };
      }
      return updated;
    });
    setOptionDrafts((prev) => ({ ...prev, [index]: "" }));
  };

  const removeFieldOption = (index, option) => {
    setFormFields((prev) => {
      const updated = [...prev];
      const current = Array.isArray(updated[index].options) ? updated[index].options : [];
      updated[index] = {
        ...updated[index],
        options: current.filter((item) => item !== option),
      };
      return updated;
    });
  };

  const updateMerchItemField = (itemIndex, field, value) => {
    setMerchItems((prev) =>
      prev.map((item, index) =>
        index === itemIndex
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    );
  };

  const updateMerchVariantField = (itemIndex, variantIndex, field, value) => {
    setMerchItems((prev) =>
      prev.map((item, index) => {
        if (index !== itemIndex) {
          return item;
        }
        const variants = Array.isArray(item.variants) ? [...item.variants] : [];
        const current = variants[variantIndex] || {
          size: "",
          color: "",
          price: "",
          stock: "",
        };
        variants[variantIndex] = {
          ...current,
          [field]: value,
        };
        return { ...item, variants };
      })
    );
  };

  const addMerchItem = () => {
    setMerchItems((prev) => [
      ...prev,
      {
        name: "",
        stock: "",
        variants: [{ size: "", color: "", price: "", stock: "" }],
      },
    ]);
  };

  const removeMerchItem = (index) => {
    setMerchItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, itemIndex) => itemIndex !== index)
    );
  };

  const addMerchVariant = (itemIndex) => {
    setMerchItems((prev) =>
      prev.map((item, index) => {
        if (index !== itemIndex) {
          return item;
        }
        const variants = Array.isArray(item.variants) ? [...item.variants] : [];
        variants.push({ size: "", color: "", price: "", stock: "" });
        return { ...item, variants };
      })
    );
  };

  const removeMerchVariant = (itemIndex, variantIndex) => {
    setMerchItems((prev) =>
      prev.map((item, index) => {
        if (index !== itemIndex) {
          return item;
        }
        const variants = Array.isArray(item.variants) ? [...item.variants] : [];
        if (variants.length <= 1) {
          return item;
        }
        return { ...item, variants: variants.filter((_, i) => i !== variantIndex) };
      })
    );
  };

  const fuzzyMatch = (term, target) => {
    if (!term) {
      return true;
    }
    if (!target) {
      return false;
    }
    const cleanTerm = term.toLowerCase().replace(/\s+/g, "");
    const cleanTarget = target.toLowerCase().replace(/\s+/g, "");
    if (cleanTarget.includes(cleanTerm)) {
      return true;
    }
    let ti = 0;
    for (let i = 0; i < cleanTarget.length && ti < cleanTerm.length; i += 1) {
      if (cleanTarget[i] === cleanTerm[ti]) {
        ti += 1;
      }
    }
    return ti === cleanTerm.length;
  };

  const getOrganizerLabel = (event) => {
    if (!event?.organizer) {
      return "N/A";
    }
    return (
      event.organizer.organizerName ||
      event.organizer.email ||
      event.organizer.contactEmail ||
      "N/A"
    );
  };

  const toggleFollowOrganizer = (organizerId) => {
    const targetId = String(organizerId);
    setUserPreferences((prev) => {
      const exists = prev.followedOrganizers.some(
        (entry) => normalizeOrganizerId(entry) === targetId
      );
      return {
        ...prev,
        followedOrganizers: exists
          ? prev.followedOrganizers.filter(
              (entry) => normalizeOrganizerId(entry) !== targetId
            )
          : [...prev.followedOrganizers, organizerId],
      };
    });
  };

  const savePreferences = async (override, statusSetter = setProfileStatus) => {
    statusSetter("Saving preferences...");
    const allowedValues = INTEREST_OPTIONS.map((option) => option.value);
    const interests = (override?.interests ?? userPreferences.interests).filter((value) =>
      allowedValues.includes(value)
    );
    const baseFollowed = override?.followedOrganizers ?? userPreferences.followedOrganizers;
    const followedIds = baseFollowed.map((entry) =>
      normalizeOrganizerId(entry)
    );
    try {
      const res = await fetch(`${API_BASE}/api/users/me/preferences`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          interests,
          followedOrganizers: followedIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        statusSetter(data.message || "Failed to save preferences");
        return;
      }
      setUserPreferences({
        interests: data.user?.interests || interests,
        followedOrganizers: data.user?.followedOrganizers || followedIds,
      });
      statusSetter("Preferences saved");
      setShowOnboarding(false);
      return true;
    } catch (error) {
      statusSetter("Failed to save preferences");
      return false;
    }
  };

  const handleOnboardingSave = async () => {
    const interests = userPreferences.interests;
    const followedOrganizers = userPreferences.followedOrganizers.map((entry) =>
      typeof entry === "string" ? entry : entry._id
    );

    if (interests.length === 0 && followedOrganizers.length === 0) {
      setOnboardingStatus("Add at least one interest or organizer to continue.");
      return;
    }

    const saved = await savePreferences(
      { interests, followedOrganizers },
      setOnboardingStatus
    );
    if (saved) {
      setParticipantTab("browse");
    }
  };

  const saveProfile = async () => {
    setProfileStatus("Saving profile...");
    try {
      const res = await fetch(`${API_BASE}/api/users/me/profile`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          firstName: profileForm.firstName,
          lastName: profileForm.lastName,
          contactNumber: profileForm.contactNumber,
          collegeName: profileForm.collegeName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileStatus(data.message || "Profile update failed");
        return;
      }
      setProfileStatus("Profile saved");
      setProfileForm((prev) => ({
        ...prev,
        firstName: data.user?.firstName || prev.firstName,
        lastName: data.user?.lastName || prev.lastName,
        contactNumber: data.user?.contactNumber || prev.contactNumber,
        collegeName: data.user?.collegeName || prev.collegeName,
      }));
    } catch (error) {
      setProfileStatus("Profile update failed");
    }
  };

  const handleProfileChange = (event) => {
    const { name, value } = event.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordField = (event) => {
    const { name, value } = event.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setPasswordStatus("Enter current and new password.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordStatus("New passwords do not match.");
      return;
    }
    setPasswordStatus("Updating password...");
    try {
      const res = await fetch(`${API_BASE}/api/auth/change-password`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordStatus(data.message || "Password update failed");
        return;
      }
      setPasswordStatus("Password updated");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      setPasswordStatus("Password update failed");
    }
  };

  const handleOrganizerProfileChange = (event) => {
    const { name, value } = event.target;
    setOrganizerProfileForm((prev) => ({ ...prev, [name]: value }));
  };

  const saveOrganizerProfile = async () => {
    setOrganizerProfileStatus("Saving organizer profile...");
    try {
      const res = await fetch(`${API_BASE}/api/users/me/organizer-profile`, {
        method: "PUT",
        headers,
        body: JSON.stringify(organizerProfileForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrganizerProfileStatus(data.message || "Profile update failed");
        return;
      }
      setOrganizerProfileStatus("Profile updated");
      setOrganizerProfileForm((prev) => ({
        ...prev,
        organizerName: data.user?.organizerName || prev.organizerName,
        category: data.user?.category || prev.category,
        description: data.user?.description || prev.description,
        contactEmail: data.user?.contactEmail || prev.contactEmail,
        contactNumber: data.user?.contactNumber || prev.contactNumber,
        discordWebhookUrl: data.user?.discordWebhookUrl || prev.discordWebhookUrl,
      }));
    } catch (error) {
      setOrganizerProfileStatus("Profile update failed");
    }
  };

  const selectOrganizerEvent = (eventId) => {
    const selected = organizerEvents.find((event) => event._id === eventId);
    setOrganizerEventId(eventId);
    setPublishEventId(eventId);
    setAnalytics(null);
    setParticipants([]);
    setParticipantsAll([]);
    setOrganizerParticipantSearch("");
    setOrganizerParticipantStatus("");
    setOrders([]);
    if (selected) {
      setEventEditForm({
        description: selected.description || "",
        registrationDeadline: selected.registrationDeadline
          ? new Date(selected.registrationDeadline).toISOString().slice(0, 10)
          : "",
        registrationLimit: selected.registrationLimit || "",
        tags: (selected.tags || []).join(", "),
      });
    }
  };

  const updateOrganizerEvent = async (eventId, updates) => {
    setOrganizerStatus("Updating event...");
    try {
      const res = await fetch(`${API_BASE}/api/events/${eventId}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrganizerStatus(data.message || "Update failed");
        return;
      }
      setOrganizerStatus("Event updated");
      await loadOrganizerEvents();
      if (organizerEventId === eventId) {
        setOrganizerEventId(eventId);
      }
    } catch (error) {
      setOrganizerStatus("Update failed");
    }
  };

  const updateOrganizerEventStatus = async (eventId, status) => {
    setOrganizerStatus("Updating status...");
    try {
      const res = await fetch(`${API_BASE}/api/events/${eventId}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrganizerStatus(data.message || "Status update failed");
        return;
      }
      setOrganizerStatus("Status updated");
      await loadOrganizerEvents();
    } catch (error) {
      setOrganizerStatus("Status update failed");
    }
  };

  const filteredEvents = events.filter((event) => {
    const term = searchTerm.trim().toLowerCase();
    const titleMatch = fuzzyMatch(term, event.title || "");
    const organizerMatch = fuzzyMatch(term, getOrganizerLabel(event));
    const matchesSearch = !term || titleMatch || organizerMatch;

    const matchesType = filterType === "all" || event.type === filterType;
    const matchesEligibility =
      filterEligibility === "all" || event.eligibility === filterEligibility;

    const startDate = event.startDate ? new Date(event.startDate) : null;
    const fromOk = filterStartDate ? startDate >= new Date(filterStartDate) : true;
    const toOk = filterEndDate ? startDate <= new Date(filterEndDate) : true;
    const followedIds = userPreferences.followedOrganizers.map((entry) =>
      normalizeOrganizerId(entry)
    );
    const organizerId = normalizeOrganizerId(event.organizer?._id || event.organizer);
    const matchesFollowed = !filterFollowedOnly || followedIds.includes(organizerId);

    return matchesSearch && matchesType && matchesEligibility && fromOk && toOk && matchesFollowed;
  });

  const trendingEvents = events
    .filter((event) => {
      if (!event.createdAt) {
        return false;
      }
      const created = new Date(event.createdAt);
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
      return created >= cutoff;
    })
    .slice(0, 5);

  const scoreEvent = (event) => {
    let score = 0;
    const organizerId = event.organizer?._id || event.organizer;
    const followed = userPreferences.followedOrganizers.map((entry) => entry._id || entry);

    if (followed.includes(organizerId)) {
      score += 3;
    }

    const interests = userPreferences.interests.map((item) => item.toLowerCase());
    const tags = (event.tags || []).map((tag) => String(tag).toLowerCase());
    const overlap = tags.filter((tag) => interests.includes(tag)).length;
    score += overlap * 2;

    const isTrending = trendingEvents.some((trend) => trend._id === event._id);
    if (isTrending) {
      score += 1;
    }

    return score;
  };

  const orderedEvents = filteredEvents.slice().sort((a, b) => {
    const scoreDiff = scoreEvent(b) - scoreEvent(a);
    if (scoreDiff !== 0) {
      return scoreDiff;
    }
    const dateA = new Date(a.startDate || 0).getTime();
    const dateB = new Date(b.startDate || 0).getTime();
    return dateA - dateB;
  });

  const eventDetail = eventDetailId
    ? orderedEvents.find((event) => event._id === eventDetailId)
    : null;

  const getEventBlockReason = (event) => {
    if (!event) {
      return "";
    }
    if (event.status === "closed" || event.status === "completed") {
      return "Registrations closed";
    }
    if (event.registrationDeadline && new Date(event.registrationDeadline) < new Date()) {
      return "Deadline passed";
    }
    return "";
  };

  const getMerchItemsForEvent = (event) =>
    Array.isArray(event?.merchandiseItems) ? event.merchandiseItems : [];

  const getSelectedMerchItem = (event, eventId) => {
    const itemName = eventInputs[eventId]?.merch?.itemName || "";
    if (!itemName) {
      return null;
    }
    return getMerchItemsForEvent(event).find((item) => item.name === itemName) || null;
  };

  const getMerchVariants = (item) =>
    Array.isArray(item?.variants) ? item.variants : [];

  const getMerchSizes = (variants) =>
    Array.from(new Set(variants.map((variant) => variant.size).filter(Boolean)));

  const getMerchColors = (variants, size) =>
    Array.from(
      new Set(
        variants
          .filter((variant) => !size || variant.size === size)
          .map((variant) => variant.color)
          .filter(Boolean)
      )
    );

  const getMerchHasSizeOptions = (variants) => getMerchSizes(variants).length > 0;

  const getMerchHasColorOptions = (variants) =>
    Array.from(new Set(variants.map((variant) => variant.color).filter(Boolean))).length > 0;

  const getMerchVariantOptions = (event, eventId) => {
    const variants = getMerchVariants(getSelectedMerchItem(event, eventId));
    const showSize = getMerchHasSizeOptions(variants);
    const showColor = getMerchHasColorOptions(variants);
    return { variants, showSize, showColor };
  };

  const getOrganizerMerchVariantOptions = (event, itemName) => {
    const items = Array.isArray(event?.merchandiseItems) ? event.merchandiseItems : [];
    const selected = items.find((item) => item.name === itemName) || null;
    const variants = getMerchVariants(selected);
    const showSize = getMerchHasSizeOptions(variants);
    const showColor = getMerchHasColorOptions(variants);
    return { variants, showSize, showColor };
  };

  const getAttendanceCounts = (list) => {
    const total = list.length;
    const attended = list.filter((entry) => entry.status === "attended").length;
    return { total, attended, pending: total - attended };
  };

  const supportsQrDetection = () =>
    typeof window !== "undefined" && typeof window.BarcodeDetector !== "undefined";

  const stopCameraScan = () => {
    if (scanFrameRef.current) {
      cancelAnimationFrame(scanFrameRef.current);
      scanFrameRef.current = null;
    }
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
  };

  const submitAttendanceScan = async (payload, isQr = true) => {
    if (!payload) {
      setScanStatus("Provide a QR payload or ticket ID");
      return;
    }
    setScanStatus("Scanning ticket...");
    setScanResult(null);
    try {
      const body = isQr ? { qrData: payload } : { ticketId: payload };
      const res = await fetch(`${API_BASE}/api/registrations/scan`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setScanStatus(data.message || "Scan failed");
        return;
      }
      setScanStatus("Attendance marked");
      setScanResult(data.registration || null);
      if (data.registration?._id) {
        setParticipants((prev) =>
          prev.map((entry) => (entry._id === data.registration._id ? data.registration : entry))
        );
        setParticipantsAll((prev) =>
          prev.map((entry) => (entry._id === data.registration._id ? data.registration : entry))
        );
        setRegistrations((prev) =>
          prev.map((entry) => (entry._id === data.registration._id ? data.registration : entry))
        );
      }
    } catch (error) {
      setScanStatus("Scan failed");
    }
  };

  const handleScanInput = () => {
    const trimmed = scanInput.trim();
    if (!trimmed) {
      setScanStatus("Provide a QR payload or ticket ID");
      return;
    }
    const isQr = trimmed.includes("TICKET:") && trimmed.includes("EVENT:");
    submitAttendanceScan(trimmed, isQr);
  };

  const handleScanFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (!supportsQrDetection()) {
      setScanStatus("QR scanning not supported in this browser");
      return;
    }
    setScanStatus("Reading QR image...");
    try {
      const bitmap = await createImageBitmap(file);
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      const results = await detector.detect(bitmap);
      if (!results.length) {
        setScanStatus("No QR code found in image");
        return;
      }
      submitAttendanceScan(results[0].rawValue, true);
    } catch (error) {
      setScanStatus("Failed to read QR image");
    }
  };

  const startCameraScan = async () => {
    if (!supportsQrDetection()) {
      setScanStatus("QR scanning not supported in this browser");
      return;
    }
    if (isScanning) {
      stopCameraScan();
      return;
    }
    setScanStatus("Starting camera...");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      const canvas = document.createElement("canvas");
      const scanFrame = async () => {
        if (!videoRef.current) {
          return;
        }
        const video = videoRef.current;
        if (video.readyState >= 2) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const results = await detector.detect(canvas);
          if (results.length) {
            stopCameraScan();
            submitAttendanceScan(results[0].rawValue, true);
            return;
          }
        }
        scanFrameRef.current = requestAnimationFrame(scanFrame);
      };
      setIsScanning(true);
      scanFrame();
    } catch (error) {
      stopCameraScan();
      setScanStatus("Camera access failed");
    }
  };

  const handleManualOverride = async () => {
    const trimmedTicket = manualTicketId.trim();
    if (!trimmedTicket) {
      setScanStatus("Enter a ticket ID to override");
      return;
    }
    const target = participantsAll.find((entry) => entry.ticketId === trimmedTicket);
    if (!target) {
      setScanStatus("Ticket not found in participant list");
      return;
    }
    setScanStatus("Updating attendance...");
    setScanResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/registrations/${target._id}/attendance`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          status: manualAttendanceStatus,
          note: manualAttendanceNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScanStatus(data.message || "Attendance update failed");
        return;
      }
      setScanStatus("Attendance updated");
      setScanResult(data.registration || null);
      setParticipants((prev) =>
        prev.map((entry) => (entry._id === data.registration._id ? data.registration : entry))
      );
      setParticipantsAll((prev) =>
        prev.map((entry) => (entry._id === data.registration._id ? data.registration : entry))
      );
    } catch (error) {
      setScanStatus("Attendance update failed");
    }
  };

  const getMerchStockForSelection = (event, eventId) => {
    const selectedItem = getSelectedMerchItem(event, eventId);
    if (!selectedItem) {
      return null;
    }
    const variants = getMerchVariants(selectedItem);
    if (variants.length === 0) {
      return selectedItem.stock ?? null;
    }
    const selectedSize = eventInputs[eventId]?.merch?.size || "";
    const selectedColor = eventInputs[eventId]?.merch?.color || "";
    const hasSize = getMerchHasSizeOptions(variants);
    const hasColor = getMerchHasColorOptions(variants);
    let match = variants.find(
      (variant) =>
        (!hasSize || variant.size === selectedSize) &&
        (!hasColor || variant.color === selectedColor)
    );
    if (!match) {
      match = variants.find((variant) => variant.stock !== undefined && variant.stock !== null);
    }
    return match?.stock ?? null;
  };

  const getMerchPriceForSelection = (event, eventId) => {
    const selectedItem = getSelectedMerchItem(event, eventId);
    if (!selectedItem) {
      return null;
    }
    const variants = getMerchVariants(selectedItem);
    if (variants.length === 0) {
      return null;
    }
    const selectedSize = eventInputs[eventId]?.merch?.size || "";
    const selectedColor = eventInputs[eventId]?.merch?.color || "";
    const hasSize = getMerchHasSizeOptions(variants);
    const hasColor = getMerchHasColorOptions(variants);
    let match = variants.find(
      (variant) =>
        (!hasSize || variant.size === selectedSize) &&
        (!hasColor || variant.color === selectedColor)
    );
    if (!match) {
      match = variants.find((variant) => variant.price !== undefined && variant.price !== null);
    }
    return match?.price ?? null;
  };

  const getMerchPurchaseBlockReason = (event, eventId) => {
    const base = getEventBlockReason(event);
    if (base) {
      return base;
    }
    const selectedItem = getSelectedMerchItem(event, eventId);
    if (!selectedItem) {
      return "Select an item";
    }
    const variants = getMerchVariants(selectedItem);
    const selectedSize = eventInputs[eventId]?.merch?.size || "";
    const selectedColor = eventInputs[eventId]?.merch?.color || "";
    if (variants.length > 0) {
      if (getMerchHasSizeOptions(variants) && !selectedSize) {
        return "Select size";
      }
      if (getMerchHasColorOptions(variants) && !selectedColor) {
        return "Select color";
      }
    }
    const quantity = Number(eventInputs[eventId]?.merch?.quantity || 1);
    const stock = getMerchStockForSelection(event, eventId);
    if (stock !== null && stock !== undefined && stock <= 0) {
      return "Out of stock";
    }
    if (stock !== null && stock !== undefined && quantity > stock) {
      return "Not enough stock";
    }
    return "";
  };

  const getRegistrationTeamName = (registration) => {
    const formData = registration?.formData;
    if (!formData || typeof formData !== "object") {
      return "";
    }
    const direct = formData["Team Name"] || formData.teamName || formData.team;
    if (direct) {
      return String(direct).trim();
    }
    const matchKey = Object.keys(formData).find((key) => /team/i.test(key));
    if (matchKey && formData[matchKey]) {
      return String(formData[matchKey]).trim();
    }
    return "";
  };

  const getRegistrationStatus = (registration) => {
    if (!registration) {
      return "";
    }
    if (registration.status === "attended") {
      return "attended";
    }
    const endDate = registration.event?.endDate
      ? new Date(registration.event.endDate)
      : null;
    if (endDate && endDate <= new Date()) {
      return "completed";
    }
    return "registered";
  };

  const upcomingRegistrations = registrations.filter((registration) => {
    const startDate = registration.event?.startDate
      ? new Date(registration.event.startDate)
      : null;
    return startDate && startDate > new Date();
  });

  const pastRegistrations = registrations.filter((registration) => {
    const startDate = registration.event?.startDate
      ? new Date(registration.event.startDate)
      : null;
    return !startDate || startDate <= new Date();
  });

  const normalRegistrations = registrations.filter(
    (registration) => registration.event?.type === "normal"
  );
  const merchRegistrations = registrations.filter(
    (registration) => registration.event?.type === "merchandise"
  );
  const completedRegistrations = registrations.filter((registration) => {
    if (registration.status === "attended") {
      return true;
    }
    const endDate = registration.event?.endDate
      ? new Date(registration.event.endDate)
      : null;
    return endDate ? endDate <= new Date() : false;
  });
  const selectedTicket = selectedTicketId
    ? registrations.find((registration) => registration.ticketId === selectedTicketId)
    : null;
  const selectedOrganizer = selectedOrganizerId
    ? organizers.find((organizer) => organizer._id === selectedOrganizerId)
    : null;
  const selectedTeam = selectedTeamId
    ? teams.find((team) => team._id === selectedTeamId)
    : null;
  const teamAcceptedCount = selectedTeam
    ? (selectedTeam.members || []).filter((member) => member.status === "accepted").length
    : 0;
  const teamInviteLink =
    selectedTeam && typeof window !== "undefined"
      ? `${window.location.origin}/?teamInvite=${selectedTeam.inviteCode}`
      : "";
  const organizerDetailEvents = selectedOrganizer
    ? events.filter(
        (event) => normalizeOrganizerId(event.organizer?._id || event.organizer) ===
          selectedOrganizerId
      )
    : [];
  const organizerUpcoming = organizerDetailEvents.filter((event) =>
    event.startDate ? new Date(event.startDate) > new Date() : false
  );
  const organizerPast = organizerDetailEvents.filter((event) =>
    event.endDate ? new Date(event.endDate) <= new Date() : false
  );
  const organizerFilteredEvents = organizerEvents.filter((event) =>
    fuzzyMatch(organizerEventSearch.trim(), event.title || "")
  );
  const organizerOngoingEvents = organizerEvents.filter(
    (event) => event.status === "ongoing"
  );
  const selectedOrganizerEvent = organizerEvents.find(
    (event) => event._id === organizerEventId
  );
  const organizerEditStatus = selectedOrganizerEvent?.status || "";
  const canEditEvent = organizerEditStatus === "draft" || organizerEditStatus === "published";
  const canEditTags = organizerEditStatus === "draft";
  const editStatusMessage =
    organizerEditStatus === "ongoing" ||
    organizerEditStatus === "completed" ||
    organizerEditStatus === "closed"
      ? "Editing is locked once an event is ongoing or completed."
      : "";
  const filteredAdminOrganizers = adminOrganizers.filter((organizer) => {
    const matchesSearch =
      fuzzyMatch(adminSearch.trim(), organizer.organizerName || "") ||
      fuzzyMatch(adminSearch.trim(), organizer.email || "") ||
      fuzzyMatch(adminSearch.trim(), organizer.contactEmail || "");
    const matchesStatus =
      adminStatusFilter === "all" ||
      (adminStatusFilter === "active" && organizer.isActive) ||
      (adminStatusFilter === "disabled" && !organizer.isActive);
    return matchesSearch && matchesStatus;
  });
  const adminStats = adminOrganizers.reduce(
    (acc, organizer) => {
      acc.total += 1;
      if (organizer.isActive) {
        acc.active += 1;
      } else {
        acc.disabled += 1;
      }
      return acc;
    },
    { total: 0, active: 0, disabled: 0 }
  );

  return (
    <div className={user ? "page" : "auth-page"}>
      {!user && (
        <section className="grid">
          <div className="panel">
            <h2>Participant Registration</h2>
            <form onSubmit={handleRegister} className="form">
              <div className="row">
                <input
                  name="firstName"
                  placeholder="First name"
                  value={registerForm.firstName}
                  onChange={handleRegisterChange}
                />
                <input
                  name="lastName"
                  placeholder="Last name"
                  value={registerForm.lastName}
                  onChange={handleRegisterChange}
                />
              </div>
              <input
                name="email"
                placeholder="Email"
                value={registerForm.email}
                onChange={handleRegisterChange}
              />
              <input
                name="password"
                type="password"
                placeholder="Password"
                value={registerForm.password}
                onChange={handleRegisterChange}
              />
              <div className="row">
                <select
                  name="participantType"
                  value={registerForm.participantType}
                  onChange={handleRegisterChange}
                >
                  <option value="IIIT">IIIT</option>
                  <option value="NON-IIIT">Non-IIIT</option>
                </select>
                <input
                  name="contactNumber"
                  placeholder="Contact number"
                  value={registerForm.contactNumber}
                  onChange={handleRegisterChange}
                />
              </div>
              <input
                name="collegeName"
                placeholder="College / Organization"
                value={registerForm.collegeName}
                onChange={handleRegisterChange}
              />
              <button type="submit" className="primary">Create account</button>
              {registerStatus && <p className="status">{registerStatus}</p>}
            </form>
          </div>

          <div className="panel">
            <h2>Login</h2>
            {authView === "login" && (
              <form onSubmit={handleLogin} className="form">
                <input
                  name="email"
                  type="email"
                  placeholder="Email"
                  value={loginForm.email}
                  onChange={handleLoginChange}
                />
                <input
                  name="password"
                  type="password"
                  placeholder="Password"
                  value={loginForm.password}
                  onChange={handleLoginChange}
                />
                <button type="submit" className="primary">Sign in</button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setAuthView("forgot")}
                >
                  Forgot password?
                </button>
                {authStatus && <p className="status">{authStatus}</p>}
              </form>
            )}
            {authView === "forgot" && (
              <form onSubmit={handleForgotPassword} className="form">
                <input
                  type="email"
                  placeholder="Registered email"
                  value={forgotEmail}
                  onChange={(event) => setForgotEmail(event.target.value)}
                />
                <button type="submit" className="primary">Send reset link</button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setAuthView("login")}
                >
                  Back to login
                </button>
                {forgotStatus && <p className="status">{forgotStatus}</p>}
              </form>
            )}
            {authView === "reset" && (
              <form onSubmit={handleResetPassword} className="form">
                <input
                  type="password"
                  placeholder="New password"
                  value={resetPassword}
                  onChange={(event) => setResetPassword(event.target.value)}
                />
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={resetConfirm}
                  onChange={(event) => setResetConfirm(event.target.value)}
                />
                <button type="submit" className="primary">Update password</button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setAuthView("login")}
                >
                  Back to login
                </button>
                {resetStatus && <p className="status">{resetStatus}</p>}
              </form>
            )}
          </div>
        </section>
      )}

      {user && (
        <header className="hero">
          <div>
            <p className="eyebrow">Register and Enjoy!</p>
            <h1>Felicity Homepage</h1>
            <p className="subtitle">
              Welcome
            </p>
          </div>
          <div className="profile-area">
            <button
              type="button"
              className="profile-button"
              onClick={handleProfileNav}
            >
              <span className="profile-label">Profile</span>
              <span className="profile-name">
                {user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : user?.email}
              </span>
            </button>
            {user?.role !== "participant" && showAccountMenu && (
              <div className="profile-menu">
                <div className="profile-meta">
                  <strong>{user?.email || "Account"}</strong>
                  <span className="muted">{user?.role}</span>
                </div>
                <button type="button" className="logout-button" onClick={handleLogout}>
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>
      )}

      {user?.role === "participant" && (
        <div className="tabs">
          <button
            type="button"
            className={`tab ${participantTab === "dashboard" ? "active" : ""}`}
            onClick={() => setParticipantTab("dashboard")}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`tab ${participantTab === "browse" ? "active" : ""}`}
            onClick={() => setParticipantTab("browse")}
          >
            Browse
          </button>
          <button
            type="button"
            className={`tab ${participantTab === "teams" ? "active" : ""}`}
            onClick={() => setParticipantTab("teams")}
          >
            Teams
          </button>
          <button
            type="button"
            className={`tab ${participantTab === "organizers" ? "active" : ""}`}
            onClick={() => setParticipantTab("organizers")}
          >
            Organizers
          </button>
          <button
            type="button"
            className={`tab ${participantTab === "profile" ? "active" : ""}`}
            onClick={() => setParticipantTab("profile")}
          >
            Profile
          </button>
          <button type="button" className="tab" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}

      {user?.role === "organizer" && (
        <div className="tabs">
          <button
            type="button"
            className={`tab ${organizerTab === "dashboard" ? "active" : ""}`}
            onClick={() => setOrganizerTab("dashboard")}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`tab ${organizerTab === "create" ? "active" : ""}`}
            onClick={() => setOrganizerTab("create")}
          >
            Create Event
          </button>
          <button
            type="button"
            className={`tab ${organizerTab === "ongoing" ? "active" : ""}`}
            onClick={() => setOrganizerTab("ongoing")}
          >
            Ongoing Events
          </button>
          <button
            type="button"
            className={`tab ${organizerTab === "profile" ? "active" : ""}`}
            onClick={() => setOrganizerTab("profile")}
          >
            Profile
          </button>
          <button type="button" className="tab" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}

      {user?.role === "admin" && (
        <div className="tabs">
          <button
            type="button"
            className={`tab ${adminTab === "dashboard" ? "active" : ""}`}
            onClick={() => setAdminTab("dashboard")}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`tab ${adminTab === "manage" ? "active" : ""}`}
            onClick={() => setAdminTab("manage")}
          >
            Manage Organizers
          </button>
          <button
            type="button"
            className={`tab ${adminTab === "resets" ? "active" : ""}`}
            onClick={() => setAdminTab("resets")}
          >
            Reset Requests
          </button>
          <button type="button" className="tab" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}

      {user?.role === "participant" && showOnboarding && participantTab !== "profile" && (
        <section className="panel onboarding">
          <h2>Onboarding</h2>
          <div className="form">
            <p className="muted">
              Select a few interests and follow organizers below to personalize your feed.
            </p>
            <div className="field">
              <span>Interests</span>
              <div className="chip-row">
                {INTEREST_OPTIONS.map((option) => {
                  const isSelected = userPreferences.interests.includes(option.value);
                  return (
                    <button
                      type="button"
                      key={`onboard-${option.value}`}
                      className={`chip-toggle ${isSelected ? "selected" : ""}`}
                      onClick={() => toggleInterest(option.value)}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="field">
              <span>Organizers to follow</span>
              <div className="organizer-list">
                {organizers
                  .slice()
                  .sort((a, b) => (b.organizerScore || 0) - (a.organizerScore || 0))
                  .map((organizer) => {
                    const isFollowed = userPreferences.followedOrganizers.some(
                      (entry) => normalizeOrganizerId(entry) === String(organizer._id)
                    );
                    return (
                      <div className="organizer-card" key={`onboarding-${organizer._id}`}>
                        <div>
                          <strong>{organizer.organizerName}</strong>
                          <span>{organizer.category}</span>
                        </div>
                        <button
                          type="button"
                          className="ghost"
                          onClick={() => toggleFollowOrganizer(organizer._id)}
                        >
                          {isFollowed ? "Unfollow" : "Follow"}
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
            <div className="row">
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  setShowOnboarding(false);
                  setParticipantTab("browse");
                }}
              >
                Skip for now
              </button>
              <button type="button" className="primary" onClick={handleOnboardingSave}>
                Save and continue
              </button>
            </div>
            {onboardingStatus && <p className="status">{onboardingStatus}</p>}
          </div>
        </section>
      )}

      {user && (user?.role !== "participant" || (!showOnboarding && participantTab === "browse")) && (
      <section className="panel events">
        <div className="events-header">
          <div>
            <h2>Public Events</h2>
            <p>Listing official events</p>
          </div>
          <div className="events-meta">
            {eventsStatus === "loading" && "Loading..."}
            {eventsStatus === "error" && "Failed to load"}
            {eventsStatus === "ok" && `${events.length} events`}
          </div>
        </div>

        <div className="filters">
          <input
            placeholder="Search events or organizers"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
          <select value={filterType} onChange={(event) => setFilterType(event.target.value)}>
            <option value="all">All types</option>
            <option value="normal">Normal</option>
            <option value="merchandise">Merchandise</option>
          </select>
          <select
            value={filterEligibility}
            onChange={(event) => setFilterEligibility(event.target.value)}
          >
            <option value="all">All eligibility</option>
            <option value="iiit-only">IIIT only</option>
            <option value="external-only">External only</option>
          </select>
          <input
            type="date"
            value={filterStartDate}
            onChange={(event) => setFilterStartDate(event.target.value)}
          />
          <input
            type="date"
            value={filterEndDate}
            onChange={(event) => setFilterEndDate(event.target.value)}
          />
          <label className="filter-toggle">
            <input
              type="checkbox"
              checked={filterFollowedOnly}
              onChange={(event) => setFilterFollowedOnly(event.target.checked)}
            />
            Followed only
          </label>
        </div>

        {trendingEvents.length > 0 && (
          <div className="trending">
            <h3>Trending (last 24h)</h3>
            <div className="trending-list">
              {trendingEvents.map((event) => (
                <span className="pill" key={`trend-${event._id}`}>{event.title}</span>
              ))}
            </div>
          </div>
        )}

        <div className="event-grid">
          {orderedEvents.map((event) => (
            <article className="event-card" key={event._id}>
              <div className="tag">{event.type}</div>
              <h3>{event.title}</h3>
              <p>{event.description}</p>
              <dl>
                <div>
                  <dt>Eligibility</dt>
                  <dd>{event.eligibility}</dd>
                </div>
                <div>
                  <dt>Dates</dt>
                  <dd>
                    {new Date(event.startDate).toLocaleDateString()} -{" "}
                    {new Date(event.endDate).toLocaleDateString()}
                  </dd>
                </div>
                <div>
                  <dt>Organizer</dt>
                  <dd>{getOrganizerLabel(event)}</dd>
                </div>
              </dl>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  setEventDetailId(event._id);
                  setParticipantTab("event-detail");
                }}
              >
                View details
              </button>
              {user?.role === "participant" && (
                <>
                  {!event.teamSettings?.enabled && event.type === "normal" && (
                    <div className="dynamic-form">
                      {event.registrationForm?.length ? (
                        event.registrationForm
                          .slice()
                          .sort((a, b) => (a.order || 0) - (b.order || 0))
                          .map((field, index) => (
                            <label className="field" key={`${field.label}-${index}`}>
                              <span>
                                {field.label}
                                {field.required ? " *" : ""}
                              </span>
                              {field.fieldType === "dropdown" && (
                                <select
                                  value={eventFormValues[event._id]?.[field.label] || ""}
                                  onChange={(eventInput) =>
                                    updateEventFormValue(
                                      event._id,
                                      field.label,
                                      eventInput.target.value,
                                      field.fieldType
                                    )
                                  }
                                >
                                  <option value="">Select...</option>
                                  {normalizeFieldOptions(field).map((option) => (
                                    <option key={option} value={option}>
                                      {option}
                                    </option>
                                  ))}
                                </select>
                              )}
                              {field.fieldType === "checkbox" &&
                                normalizeFieldOptions(field).length > 0 && (
                                  <div className="field-options">
                                    {normalizeFieldOptions(field).map((option) => {
                                      const selected = Array.isArray(
                                        eventFormValues[event._id]?.[field.label]
                                      )
                                        ? eventFormValues[event._id]?.[field.label]
                                        : [];
                                      return (
                                        <label
                                          className="field-option"
                                          key={`${field.label}-${option}`}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={selected.includes(option)}
                                            onChange={(eventInput) =>
                                              updateEventFormValue(
                                                event._id,
                                                field.label,
                                                {
                                                  option,
                                                  checked: eventInput.target.checked,
                                                },
                                                field.fieldType
                                              )
                                            }
                                          />
                                          <span>{option}</span>
                                        </label>
                                      );
                                    })}
                                  </div>
                                )}
                              {field.fieldType === "checkbox" &&
                                normalizeFieldOptions(field).length === 0 && (
                                <input
                                  type="checkbox"
                                  checked={Boolean(eventFormValues[event._id]?.[field.label])}
                                  onChange={(eventInput) =>
                                    updateEventFormValue(
                                      event._id,
                                      field.label,
                                      eventInput.target.checked,
                                      field.fieldType
                                    )
                                  }
                                />
                              )}
                              {field.fieldType === "file" && (
                                <input
                                  type="file"
                                  onChange={(eventInput) =>
                                    updateEventFormValue(
                                      event._id,
                                      field.label,
                                      eventInput.target.files?.[0]?.name || "",
                                      field.fieldType
                                    )
                                  }
                                />
                              )}
                              {field.fieldType !== "dropdown" &&
                                field.fieldType !== "checkbox" &&
                                field.fieldType !== "file" && (
                                <input
                                  type="text"
                                  value={eventFormValues[event._id]?.[field.label] || ""}
                                  onChange={(eventInput) =>
                                    updateEventFormValue(
                                      event._id,
                                      field.label,
                                      eventInput.target.value,
                                      field.fieldType
                                    )
                                  }
                                />
                              )}
                            </label>
                          ))
                      ) : (
                        <span className="muted">No form required for this event.</span>
                      )}
                    </div>
                  )}
                  {!event.teamSettings?.enabled && event.type === "merchandise" && (
                    <div className="merch">
                      <select
                        value={eventInputs[event._id]?.merch?.itemName || ""}
                        onChange={(eventInput) =>
                          updateEventMerch(event._id, "itemName", eventInput.target.value)
                        }
                      >
                        <option value="">Select item</option>
                        {getMerchItemsForEvent(event).map((item) => (
                          <option key={`${event._id}-${item.name}`} value={item.name}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                      {(() => {
                        const { variants, showSize, showColor } = getMerchVariantOptions(
                          event,
                          event._id
                        );
                        if (variants.length === 0 || (!showSize && !showColor)) {
                          return null;
                        }
                        return (
                          <div className="row">
                            {showSize && (
                              <select
                                value={eventInputs[event._id]?.merch?.size || ""}
                                onChange={(eventInput) =>
                                  updateEventMerch(event._id, "size", eventInput.target.value)
                                }
                              >
                                <option value="">Select size</option>
                                {getMerchSizes(variants).map((size) => (
                                  <option key={`${event._id}-size-${size}`} value={size}>
                                    {size}
                                  </option>
                                ))}
                              </select>
                            )}
                            {showColor && (
                              <select
                                value={eventInputs[event._id]?.merch?.color || ""}
                                onChange={(eventInput) =>
                                  updateEventMerch(event._id, "color", eventInput.target.value)
                                }
                              >
                                <option value="">Select color</option>
                                {getMerchColors(
                                  variants,
                                  eventInputs[event._id]?.merch?.size || ""
                                ).map((color) => (
                                  <option key={`${event._id}-color-${color}`} value={color}>
                                    {color}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        );
                      })()}
                      {getMerchPriceForSelection(event, event._id) !== null &&
                        getMerchPriceForSelection(event, event._id) !== undefined && (
                        <span className="muted">
                          Price: ₹{getMerchPriceForSelection(event, event._id)}
                        </span>
                      )}
                      <input
                        placeholder="Quantity"
                        type="number"
                        min="1"
                        value={eventInputs[event._id]?.merch?.quantity || "1"}
                        onChange={(eventInput) =>
                          updateEventMerch(event._id, "quantity", eventInput.target.value)
                        }
                      />
                    </div>
                  )}
                  {!event.teamSettings?.enabled ? (
                    <button
                      type="button"
                      className="primary"
                      disabled={Boolean(
                        event.type === "merchandise"
                          ? getMerchPurchaseBlockReason(event, event._id)
                          : getEventBlockReason(event)
                      )}
                      onClick={() => handleRegisterEvent(event)}
                    >
                      {event.type === "merchandise"
                        ? getMerchPurchaseBlockReason(event, event._id) || "Purchase"
                        : getEventBlockReason(event) || "Register"}
                    </button>
                  ) : (
                    <p className="muted">
                      Team registration required. Open details to create or join a team.
                    </p>
                  )}
                </>
              )}
            </article>
          ))}
        </div>

        {registrationStatus && <p className="status">{registrationStatus}</p>}

        {user?.role === "participant" && (
          <div className="registrations">
            <button type="button" onClick={loadMyRegistrations} className="ghost">
              Load my registrations
            </button>
            <div className="registration-list">
              {registrations.map((registration) => (
                <div className="registration-item" key={registration._id}>
                  <div>
                    <strong>{registration.event?.title}</strong>
                    <span>{registration.ticketId}</span>
                  </div>
                  <span className="muted">{registration.status}</span>
                </div>
              ))}
              {registrations.length === 0 && (
                <span className="muted">No registrations yet.</span>
              )}
            </div>
            <div className="ticket-grid">
              {registrations
                .filter((registration) => registration.qrCodeImage)
                .map((registration) => (
                  <div className="ticket" key={`${registration._id}-qr`}>
                    <img src={registration.qrCodeImage} alt="Ticket QR" />
                    <span>{registration.ticketId}</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </section>
      )}

      {user?.role === "participant" && !showOnboarding && participantTab === "event-detail" && (
        <section className="panel event-detail-page">
          <div className="panel-header">
            <div>
              <h2>Event Details</h2>
              <p className="muted">Full event information and registration.</p>
            </div>
            <button
              type="button"
              className="ghost"
              onClick={() => setParticipantTab("browse")}
            >
              Back to Browse
            </button>
          </div>
          {!eventDetail && <p className="muted">Event not found.</p>}
          {eventDetail && (
            <>
              <div className="detail-grid">
                <div>
                  <span className="detail-label">Name</span>
                  <strong>{eventDetail.title}</strong>
                </div>
                <div>
                  <span className="detail-label">Organizer</span>
                  <strong>{getOrganizerLabel(eventDetail)}</strong>
                </div>
                <div>
                  <span className="detail-label">Location</span>
                  <strong>{eventDetail.location}</strong>
                </div>
                <div>
                  <span className="detail-label">Type</span>
                  <strong>{eventDetail.type}</strong>
                </div>
                <div>
                  <span className="detail-label">Eligibility</span>
                  <strong>{eventDetail.eligibility}</strong>
                </div>
                {eventDetail.teamSettings?.enabled && (
                  <div>
                    <span className="detail-label">Team size</span>
                    <strong>
                      {eventDetail.teamSettings.minSize} - {eventDetail.teamSettings.maxSize}
                    </strong>
                  </div>
                )}
                <div>
                  <span className="detail-label">Status</span>
                  <strong>{eventDetail.status}</strong>
                </div>
                <div>
                  <span className="detail-label">Deadline</span>
                  <strong>{new Date(eventDetail.registrationDeadline).toLocaleDateString()}</strong>
                </div>
                <div>
                  <span className="detail-label">Dates</span>
                  <strong>
                    {new Date(eventDetail.startDate).toLocaleDateString()} -{" "}
                    {new Date(eventDetail.endDate).toLocaleDateString()}
                  </strong>
                </div>
                <div>
                  <span className="detail-label">Fee</span>
                  <strong>{eventDetail.registrationFee || 0}</strong>
                </div>
                <div>
                  <span className="detail-label">Limit</span>
                  <strong>{eventDetail.registrationLimit || "Unlimited"}</strong>
                </div>
              </div>
              <p className="muted">{eventDetail.description}</p>

              {eventDetail.type === "normal" && (
                <div className="dynamic-form">
                  {eventDetail.registrationForm?.length ? (
                    eventDetail.registrationForm
                      .slice()
                      .sort((a, b) => (a.order || 0) - (b.order || 0))
                      .map((field, index) => (
                        <label className="field" key={`${field.label}-${index}`}>
                          <span>
                            {field.label}
                            {field.required ? " *" : ""}
                          </span>
                          {field.fieldType === "dropdown" && (
                            <select
                              value={eventFormValues[eventDetail._id]?.[field.label] || ""}
                              onChange={(eventInput) =>
                                updateEventFormValue(
                                  eventDetail._id,
                                  field.label,
                                  eventInput.target.value,
                                  field.fieldType
                                )
                              }
                            >
                              <option value="">Select...</option>
                              {normalizeFieldOptions(field).map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          )}
                          {field.fieldType === "checkbox" &&
                            normalizeFieldOptions(field).length > 0 && (
                              <div className="field-options">
                                {normalizeFieldOptions(field).map((option) => {
                                  const selected = Array.isArray(
                                    eventFormValues[eventDetail._id]?.[field.label]
                                  )
                                    ? eventFormValues[eventDetail._id]?.[field.label]
                                    : [];
                                  return (
                                    <label className="field-option" key={`${field.label}-${option}`}>
                                      <input
                                        type="checkbox"
                                        checked={selected.includes(option)}
                                        onChange={(eventInput) =>
                                          updateEventFormValue(
                                            eventDetail._id,
                                            field.label,
                                            {
                                              option,
                                              checked: eventInput.target.checked,
                                            },
                                            field.fieldType
                                          )
                                        }
                                      />
                                      <span>{option}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          {field.fieldType === "checkbox" &&
                            normalizeFieldOptions(field).length === 0 && (
                            <input
                              type="checkbox"
                              checked={Boolean(eventFormValues[eventDetail._id]?.[field.label])}
                              onChange={(eventInput) =>
                                updateEventFormValue(
                                  eventDetail._id,
                                  field.label,
                                  eventInput.target.checked,
                                  field.fieldType
                                )
                              }
                            />
                          )}
                          {field.fieldType === "file" && (
                            <input
                              type="file"
                              onChange={(eventInput) =>
                                updateEventFormValue(
                                  eventDetail._id,
                                  field.label,
                                  eventInput.target.files?.[0]?.name || "",
                                  field.fieldType
                                )
                              }
                            />
                          )}
                          {field.fieldType !== "dropdown" &&
                            field.fieldType !== "checkbox" &&
                            field.fieldType !== "file" && (
                              <input
                                type="text"
                                value={eventFormValues[eventDetail._id]?.[field.label] || ""}
                                onChange={(eventInput) =>
                                  updateEventFormValue(
                                    eventDetail._id,
                                    field.label,
                                    eventInput.target.value,
                                    field.fieldType
                                  )
                                }
                              />
                            )}
                        </label>
                      ))
                  ) : (
                    <span className="muted">No form required for this event.</span>
                  )}
                </div>
              )}

              {eventDetail.type === "merchandise" && (
                <div className="merch">
                  <select
                    value={eventInputs[eventDetail._id]?.merch?.itemName || ""}
                    onChange={(eventInput) =>
                      updateEventMerch(eventDetail._id, "itemName", eventInput.target.value)
                    }
                  >
                    <option value="">Select item</option>
                    {getMerchItemsForEvent(eventDetail).map((item) => (
                      <option key={`${eventDetail._id}-${item.name}`} value={item.name}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  {getMerchVariants(getSelectedMerchItem(eventDetail, eventDetail._id)).length > 0 && (
                    (() => {
                      const { variants, showSize, showColor } = getMerchVariantOptions(
                        eventDetail,
                        eventDetail._id
                      );
                      if (variants.length === 0 || (!showSize && !showColor)) {
                        return null;
                      }
                      return (
                        <div className="row">
                          {showSize && (
                            <select
                              value={eventInputs[eventDetail._id]?.merch?.size || ""}
                              onChange={(eventInput) =>
                                updateEventMerch(eventDetail._id, "size", eventInput.target.value)
                              }
                            >
                              <option value="">Select size</option>
                              {getMerchSizes(variants).map((size) => (
                                <option key={`${eventDetail._id}-size-${size}`} value={size}>
                                  {size}
                                </option>
                              ))}
                            </select>
                          )}
                          {showColor && (
                            <select
                              value={eventInputs[eventDetail._id]?.merch?.color || ""}
                              onChange={(eventInput) =>
                                updateEventMerch(eventDetail._id, "color", eventInput.target.value)
                              }
                            >
                              <option value="">Select color</option>
                              {getMerchColors(
                                variants,
                                eventInputs[eventDetail._id]?.merch?.size || ""
                              ).map((color) => (
                                <option key={`${eventDetail._id}-color-${color}`} value={color}>
                                  {color}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      );
                    })()
                  )}
                  {getMerchPriceForSelection(eventDetail, eventDetail._id) !== null &&
                    getMerchPriceForSelection(eventDetail, eventDetail._id) !== undefined && (
                    <span className="muted">
                      Price: ₹{getMerchPriceForSelection(eventDetail, eventDetail._id)}
                    </span>
                  )}
                  <input
                    placeholder="Quantity"
                    type="number"
                    min="1"
                    value={eventInputs[eventDetail._id]?.merch?.quantity || "1"}
                    onChange={(eventInput) =>
                      updateEventMerch(eventDetail._id, "quantity", eventInput.target.value)
                    }
                  />
                </div>
              )}

              {eventDetail.teamSettings?.enabled && (
                <div className="team-register">
                  <h4>Team Registration</h4>
                  <p className="muted">
                    Team size {eventDetail.teamSettings.minSize} to {eventDetail.teamSettings.maxSize}.
                    Share the invite code/link with teammates.
                  </p>
                  <div className="row">
                    <input
                      placeholder="Team name"
                      value={teamFormDrafts[eventDetail._id]?.name || ""}
                      onChange={(eventInput) =>
                        updateTeamDraft(eventDetail._id, "name", eventInput.target.value)
                      }
                    />
                    <select
                      value={teamFormDrafts[eventDetail._id]?.size || eventDetail.teamSettings.minSize}
                      onChange={(eventInput) =>
                        updateTeamDraft(eventDetail._id, "size", eventInput.target.value)
                      }
                    >
                      {Array.from(
                        { length: eventDetail.teamSettings.maxSize - eventDetail.teamSettings.minSize + 1 },
                        (_, idx) => eventDetail.teamSettings.minSize + idx
                      ).map((size) => (
                        <option key={`team-size-${eventDetail._id}-${size}`} value={size}>
                          {size} members
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    className="primary"
                    disabled={Boolean(getEventBlockReason(eventDetail))}
                    onClick={() => createTeam(eventDetail)}
                  >
                    {getEventBlockReason(eventDetail) || "Create team"}
                  </button>
                  {teamInviteInfo[eventDetail._id]?.code && (
                    <div className="muted">
                      Invite code: {teamInviteInfo[eventDetail._id].code}
                      {teamInviteInfo[eventDetail._id].link && (
                        <span> | Link: {teamInviteInfo[eventDetail._id].link}</span>
                      )}
                    </div>
                  )}
                  <div className="row">
                    <input
                      placeholder="Have a team code?"
                      value={joinCode}
                      onChange={(eventInput) => setJoinCode(eventInput.target.value)}
                    />
                    <button type="button" className="ghost" onClick={joinTeam}>
                      Join team
                    </button>
                  </div>
                  {teamStatus && <p className="status">{teamStatus}</p>}
                </div>
              )}

              {!eventDetail.teamSettings?.enabled && (
                <>
                  <button
                    type="button"
                    className="primary"
                    disabled={Boolean(
                      eventDetail.type === "merchandise"
                        ? getMerchPurchaseBlockReason(eventDetail, eventDetail._id)
                        : getEventBlockReason(eventDetail)
                    )}
                    onClick={() => handleRegisterEvent(eventDetail)}
                  >
                    {eventDetail.type === "merchandise"
                      ? getMerchPurchaseBlockReason(eventDetail, eventDetail._id) || "Purchase"
                      : getEventBlockReason(eventDetail) || "Register"}
                  </button>
                  {registrationStatus && <p className="status">{registrationStatus}</p>}
                </>
              )}
            </>
          )}
        </section>
      )}

      {user?.role === "participant" && !showOnboarding && participantTab === "dashboard" && (
        <section className="panel dashboard">
          <div className="panel-header">
            <div>
              <h2>My Events Dashboard</h2>
              <p className="muted">Track your registrations, tickets, and history.</p>
            </div>
            <button type="button" className="ghost" onClick={loadMyRegistrations}>
              Refresh registrations
            </button>
          </div>
          <div className="tabs sub-tabs">
            <button
              type="button"
              className={`tab ${myEventsTab === "upcoming" ? "active" : ""}`}
              onClick={() => setMyEventsTab("upcoming")}
            >
              Upcoming
            </button>
            <button
              type="button"
              className={`tab ${myEventsTab === "normal" ? "active" : ""}`}
              onClick={() => setMyEventsTab("normal")}
            >
              Normal
            </button>
            <button
              type="button"
              className={`tab ${myEventsTab === "merchandise" ? "active" : ""}`}
              onClick={() => setMyEventsTab("merchandise")}
            >
              Merchandise
            </button>
            <button
              type="button"
              className={`tab ${myEventsTab === "completed" ? "active" : ""}`}
              onClick={() => setMyEventsTab("completed")}
            >
              Completed
            </button>
          </div>
          <div className="registration-list">
            {myEventsTab === "upcoming" && upcomingRegistrations.length === 0 && (
              <p className="muted">No upcoming events.</p>
            )}
            {myEventsTab === "normal" && normalRegistrations.length === 0 && (
              <p className="muted">No normal registrations.</p>
            )}
            {myEventsTab === "merchandise" && merchRegistrations.length === 0 && (
              <p className="muted">No merchandise purchases.</p>
            )}
            {myEventsTab === "completed" && completedRegistrations.length === 0 && (
              <p className="muted">No completed events yet.</p>
            )}
            {(myEventsTab === "upcoming" ? upcomingRegistrations : myEventsTab === "normal"
              ? normalRegistrations
              : myEventsTab === "merchandise"
                ? merchRegistrations
                : myEventsTab === "completed"
                  ? completedRegistrations
                  : []
            ).map((registration) => (
              <div className="registration-item" key={`dash-${registration._id}`}>
                <div>
                  <strong>{registration.event?.title}</strong>
                  <span className="muted">{registration.event?.type}</span>
                  <span className="muted">
                    {getRegistrationTeamName(registration)
                      ? `Team: ${getRegistrationTeamName(registration)}`
                      : "Team: -"}
                  </span>
                  <span className="muted">
                    Status: {getRegistrationStatus(registration)}
                  </span>
                </div>
                <div className="ticket-actions">
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => setSelectedTicketId(registration.ticketId)}
                  >
                    {registration.ticketId}
                  </button>
                  <span className="muted">
                    {registration.event?.startDate
                      ? new Date(registration.event.startDate).toLocaleDateString()
                      : ""}
                  </span>
                </div>
                {myEventsTab === "completed" && registration.status === "attended" && (
                  <div className="form">
                    <h4>Anonymous Feedback</h4>
                    <div className="row">
                      <select
                        value={feedbackDrafts[registration.event?._id]?.rating || ""}
                        onChange={(event) =>
                          updateFeedbackDraft(
                            registration.event?._id,
                            "rating",
                            event.target.value
                          )
                        }
                      >
                        <option value="">Rating (1-5)</option>
                        {[1, 2, 3, 4, 5].map((value) => (
                          <option key={`rating-${registration._id}-${value}`} value={value}>
                            {value}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => submitFeedback(registration.event?._id)}
                      >
                        Submit
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Share your feedback"
                      value={feedbackDrafts[registration.event?._id]?.comment || ""}
                      onChange={(event) =>
                        updateFeedbackDraft(
                          registration.event?._id,
                          "comment",
                          event.target.value
                        )
                      }
                    />
                    {feedbackStatus && <p className="status">{feedbackStatus}</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
          {selectedTicket && (
            <div className="ticket-preview">
              <h3>Ticket Details</h3>
              <div className="ticket-preview-body">
                <div>
                  <strong>{selectedTicket.event?.title}</strong>
                  <span>{selectedTicket.ticketId}</span>
                  <span>{getOrganizerLabel(selectedTicket.event)}</span>
                </div>
                {selectedTicket.qrCodeImage && (
                  <img src={selectedTicket.qrCodeImage} alt="Ticket QR" />
                )}
              </div>
              <div className="row">
                <input
                  placeholder="Paste QR payload (optional)"
                  value={scanInput}
                  onChange={(event) => setScanInput(event.target.value)}
                />
                <button type="button" className="ghost" onClick={handleScanInput}>
                  Scan QR payload
                </button>
              </div>
              <div className="row">
                <label className="field">
                  <span>Scan QR image</span>
                  <input type="file" accept="image/*" onChange={handleScanFile} />
                </label>
                <button type="button" className="ghost" onClick={startCameraScan}>
                  {isScanning ? "Stop camera" : "Scan with camera"}
                </button>
              </div>
              {isScanning && <video ref={videoRef} className="scan-video" playsInline />}
              {scanStatus && <p className="status">{scanStatus}</p>}
            </div>
          )}
        </section>
      )}

      {user?.role === "participant" && participantTab === "profile" && (
        <section className="panel">
          <h2>Profile</h2>
          <div className="form">
            <div className="row">
              <input
                name="firstName"
                placeholder="First name"
                value={profileForm.firstName}
                onChange={handleProfileChange}
              />
              <input
                name="lastName"
                placeholder="Last name"
                value={profileForm.lastName}
                onChange={handleProfileChange}
              />
            </div>
            <div className="row">
              <input value={user?.email || ""} readOnly placeholder="Email (read-only)" />
              <input
                value={user?.participantType || ""}
                readOnly
                placeholder="Participant type (read-only)"
              />
            </div>
            <div className="row">
              <input
                name="contactNumber"
                placeholder="Contact number"
                value={profileForm.contactNumber}
                onChange={handleProfileChange}
              />
              <input
                name="collegeName"
                placeholder="College / Organization"
                value={profileForm.collegeName}
                onChange={handleProfileChange}
              />
            </div>
            <div className="field">
              <span>Interests</span>
              <div className="chip-row">
                {INTEREST_OPTIONS.map((option) => {
                  const isSelected = userPreferences.interests.includes(option.value);
                  return (
                    <button
                      type="button"
                      key={`profile-${option.value}`}
                      className={`chip-toggle ${isSelected ? "selected" : ""}`}
                      onClick={() => toggleInterest(option.value)}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="organizer-list">
              {organizers.map((organizer) => {
                const isFollowed = userPreferences.followedOrganizers.some(
                  (entry) => normalizeOrganizerId(entry) === String(organizer._id)
                );
                return (
                  <div className="organizer-card" key={`profile-${organizer._id}`}>
                    <div>
                      <strong>{organizer.organizerName}</strong>
                      <span>{organizer.category}</span>
                    </div>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => toggleFollowOrganizer(organizer._id)}
                    >
                      {isFollowed ? "Unfollow" : "Follow"}
                    </button>
                  </div>
                );
              })}
            </div>
            <button type="button" className="primary" onClick={saveProfile}>
              Save profile
            </button>
            <button type="button" className="ghost" onClick={savePreferences}>
              Save preferences
            </button>
            <button type="button" className="logout-button" onClick={handleLogout}>
              Log out
            </button>
            {profileStatus && <p className="status">{profileStatus}</p>}
          </div>
          <form className="form" onSubmit={submitResetRequest}>
            <h3>Password Reset Request</h3>
            <textarea
              rows={3}
              placeholder="Reason for reset"
              value={resetReason}
              onChange={(event) => setResetReason(event.target.value)}
            />
            <button type="submit" className="ghost">
              Submit request
            </button>
            {resetRequestStatus && <p className="status">{resetRequestStatus}</p>}
          </form>
        </section>
      )}

      {user?.role === "participant" && !showOnboarding && participantTab === "organizers" && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Clubs / Organizers</h2>
              <p className="muted">Follow organizers to tune your recommendations.</p>
            </div>
          </div>
          <div className="organizer-list">
            {organizers
              .slice()
              .sort((a, b) => (b.organizerScore || 0) - (a.organizerScore || 0))
              .map((organizer) => {
              const isFollowed = userPreferences.followedOrganizers.some(
                (entry) => normalizeOrganizerId(entry) === String(organizer._id)
              );
              return (
                <div className="organizer-card" key={`club-${organizer._id}`}>
                  <div>
                    <strong>{organizer.organizerName}</strong>
                    <span>{organizer.category}</span>
                    <span className="muted">{organizer.description}</span>
                  </div>
                  <div className="organizer-actions">
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => setSelectedOrganizerId(organizer._id)}
                    >
                      View
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => toggleFollowOrganizer(organizer._id)}
                    >
                      {isFollowed ? "Unfollow" : "Follow"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedOrganizer && (
            <div className="organizer-detail">
              <h3>{selectedOrganizer.organizerName}</h3>
              <p className="muted">{selectedOrganizer.description}</p>
              <div className="detail-grid">
                <div>
                  <span className="detail-label">Category</span>
                  <strong>{selectedOrganizer.category}</strong>
                </div>
                <div>
                  <span className="detail-label">Contact</span>
                  <strong>{selectedOrganizer.contactEmail}</strong>
                </div>
              </div>
              <div className="grid-two">
                <div>
                  <h4>Upcoming Events</h4>
                  {organizerUpcoming.length === 0 && (
                    <p className="muted">No upcoming events.</p>
                  )}
                  {organizerUpcoming.map((event) => (
                    <div className="registration-item" key={`org-up-${event._id}`}>
                      <div>
                        <strong>{event.title}</strong>
                        <span className="muted">{event.type}</span>
                      </div>
                      <span className="muted">
                        {new Date(event.startDate).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
                <div>
                  <h4>Past Events</h4>
                  {organizerPast.length === 0 && (
                    <p className="muted">No past events.</p>
                  )}
                  {organizerPast.map((event) => (
                    <div className="registration-item" key={`org-past-${event._id}`}>
                      <div>
                        <strong>{event.title}</strong>
                        <span className="muted">{event.type}</span>
                      </div>
                      <span className="muted">
                        {new Date(event.endDate).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {user?.role === "participant" && !showOnboarding && participantTab === "teams" && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Hackathon Teams</h2>
              <p className="muted">Create or join a team for team-based events.</p>
            </div>
            <button type="button" className="ghost" onClick={loadMyTeams}>
              Refresh teams
            </button>
          </div>
          <div className="row">
            <input
              placeholder="Join with invite code"
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value)}
            />
            <button type="button" className="ghost" onClick={joinTeam}>
              Join team
            </button>
          </div>
          {teamStatus && <p className="status">{teamStatus}</p>}
          {myInvites.length > 0 && (
            <div className="table">
              <div className="table-head">
                <span>Event</span>
                <span>Team</span>
                <span>Action</span>
              </div>
              {myInvites.map((invite) => (
                <div className="table-row" key={invite._id}>
                  <span>{invite.team?.event?.title || "Event"}</span>
                  <span>{invite.team?.name || "Team"}</span>
                  <span>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => joinTeam(invite.code)}
                    >
                      Join
                    </button>
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="team-grid">
            {teams.map((team) => (
              <div className="team-card" key={team._id}>
                <div>
                  <strong>{team.name}</strong>
                  <span className="muted">{team.event?.title}</span>
                  <span className="muted">
                    {(team.members || []).filter((member) => member.status === "accepted").length} / {team.size} members
                  </span>
                  <span className="muted">Status: {team.status}</span>
                </div>
                <button type="button" className="ghost" onClick={() => selectTeam(team._id)}>
                  View
                </button>
              </div>
            ))}
            {teams.length === 0 && <p className="muted">No teams yet.</p>}
          </div>

          {selectedTeam && (
            <div className="team-detail">
              <h3>{selectedTeam.name}</h3>
              <p className="muted">Invite code: {selectedTeam.inviteCode}</p>
              {teamInviteLink && (
                <p className="muted">Invite link: {teamInviteLink}</p>
              )}
              <div className="stats">
                <div>
                  <span>Members</span>
                  <strong>
                    {teamAcceptedCount} / {selectedTeam.size}
                  </strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{selectedTeam.status}</strong>
                </div>
              </div>

              {String(selectedTeam.leader?._id || selectedTeam.leader) === String(user?.id || user?._id) &&
                selectedTeam.status !== "complete" && (
                <div className="form">
                  <h4>Invite members</h4>
                  <div className="row">
                    <input
                      placeholder="Emails (comma separated)"
                      value={inviteEmails}
                      onChange={(event) => setInviteEmails(event.target.value)}
                    />
                    <button type="button" className="ghost" onClick={createInvites}>
                      Send invites
                    </button>
                  </div>
                </div>
              )}

              {teamInvites.length > 0 && (
                <div className="table">
                  <div className="table-head">
                    <span>Email</span>
                    <span>Status</span>
                  </div>
                  {teamInvites.map((invite) => (
                    <div className="table-row" key={invite._id}>
                      <span>{invite.email || "(link invite)"}</span>
                      <span>{invite.status}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="table">
                <div className="table-head">
                  <span>Member</span>
                  <span>Status</span>
                </div>
                {(selectedTeam.members || []).map((member) => (
                  <div className="table-row" key={member.user?._id || member.user}>
                    <span>
                      {member.user?.firstName} {member.user?.lastName}
                    </span>
                    <span>{member.status}</span>
                  </div>
                ))}
              </div>

              {selectedTeam.status === "complete" && (
                <div className="team-chat">
                  <div className="team-chat-header">
                    <h4>Team Chat</h4>
                    <span className="muted">
                      Online: {onlineUsers.length}
                    </span>
                  </div>
                  <div className="team-chat-body">
                    {teamMessages.map((message) => (
                      <div className="chat-message" key={message._id}>
                        <div>
                          <strong>
                            {message.sender?.firstName} {message.sender?.lastName}
                          </strong>
                          <span className="muted">
                            {new Date(message.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                        {message.content && <p>{message.content}</p>}
                        {message.attachment?.url && (
                          <a href={message.attachment.url} target="_blank" rel="noreferrer">
                            {message.attachment.name || "Shared link"}
                          </a>
                        )}
                      </div>
                    ))}
                    {teamMessages.length === 0 && (
                      <p className="muted">No messages yet.</p>
                    )}
                  </div>
                  {typingUsers.length > 0 && (
                    <p className="muted">
                      {typingUsers.map((entry) => entry.name).join(", ")} typing...
                    </p>
                  )}
                  <div className="row">
                    <input
                      placeholder="Write a message"
                      value={chatInput}
                      onChange={(event) => {
                        setChatInput(event.target.value);
                        notifyTyping(true);
                        if (typingTimeoutRef.current) {
                          clearTimeout(typingTimeoutRef.current);
                        }
                        typingTimeoutRef.current = setTimeout(() => notifyTyping(false), 800);
                      }}
                    />
                    <button type="button" className="ghost" onClick={sendTeamMessage}>
                      Send
                    </button>
                  </div>
                  <input
                    placeholder="Share a link"
                    value={chatAttachment}
                    onChange={(event) => setChatAttachment(event.target.value)}
                  />
                  {chatStatus && <p className="status">{chatStatus}</p>}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {user?.role === "organizer" && organizerTab === "dashboard" && (
        <section className="panel organizer" id="organizer-console">
          <div className="panel-header">
            <div>
              <h2>Organizer Dashboard</h2>
              <p className="muted">Manage events, analytics, and participants.</p>
            </div>
            <button type="button" className="ghost" onClick={loadOrganizerEvents}>
              Refresh events
            </button>
          </div>
          <div className="stats">
            <div>
              <span>Total Events</span>
              <strong>{organizerSummary.total}</strong>
            </div>
            <div>
              <span>Published</span>
              <strong>{organizerSummary.published}</strong>
            </div>
            <div>
              <span>Ongoing</span>
              <strong>{organizerSummary.ongoing}</strong>
            </div>
            <div>
              <span>Completed</span>
              <strong>{organizerSummary.completed}</strong>
            </div>
            <div>
              <span>Registrations</span>
              <strong>{organizerSummary.registrations}</strong>
            </div>
            <div>
              <span>Revenue</span>
              <strong>{organizerSummary.revenue}</strong>
            </div>
          </div>
          <input
            placeholder="Search your events"
            value={organizerEventSearch}
            onChange={(event) => setOrganizerEventSearch(event.target.value)}
          />
          <div className="carousel">
            {organizerFilteredEvents.map((event) => (
              <div className="carousel-card" key={`org-${event._id}`}>
                <div className="tag">{event.status}</div>
                <h3>{event.title}</h3>
                <p className="muted">{event.type}</p>
                <p className="muted">
                  {new Date(event.startDate).toLocaleDateString()} -{" "}
                  {new Date(event.endDate).toLocaleDateString()}
                </p>
                <button type="button" className="ghost" onClick={() => selectOrganizerEvent(event._id)}>
                  View details
                </button>
              </div>
            ))}
            {organizerFilteredEvents.length === 0 && (
              <p className="muted">No events found yet.</p>
            )}
          </div>

          {selectedOrganizerEvent && (
            <div className="event-detail-panel">
              <h3>Event Overview</h3>
              <div className="detail-grid">
                <div>
                  <span className="detail-label">Name</span>
                  <strong>{selectedOrganizerEvent.title}</strong>
                </div>
                <div>
                  <span className="detail-label">Type</span>
                  <strong>{selectedOrganizerEvent.type}</strong>
                </div>
                <div>
                  <span className="detail-label">Status</span>
                  <strong>{selectedOrganizerEvent.status}</strong>
                </div>
                <div>
                  <span className="detail-label">Eligibility</span>
                  <strong>{selectedOrganizerEvent.eligibility}</strong>
                </div>
              </div>
              <div className="row">
                {selectedOrganizerEvent.status === "draft" && (
                  <button
                    type="button"
                    className="primary"
                    onClick={() => publishEvent(selectedOrganizerEvent._id)}
                  >
                    Publish event
                  </button>
                )}
                {selectedOrganizerEvent.status === "published" && (
                  <>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => updateOrganizerEventStatus(selectedOrganizerEvent._id, "ongoing")}
                    >
                      Mark ongoing
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => updateOrganizerEventStatus(selectedOrganizerEvent._id, "closed")}
                    >
                      Close registrations
                    </button>
                  </>
                )}
                {selectedOrganizerEvent.status === "ongoing" && (
                  <>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => updateOrganizerEventStatus(selectedOrganizerEvent._id, "completed")}
                    >
                      Mark completed
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => updateOrganizerEventStatus(selectedOrganizerEvent._id, "closed")}
                    >
                      Close event
                    </button>
                  </>
                )}
              </div>

              <div className="form">
                <h4>Edit Event</h4>
                {!canEditEvent && editStatusMessage && (
                  <p className="muted">{editStatusMessage}</p>
                )}
                <textarea
                  rows={2}
                  placeholder="Update description"
                  value={eventEditForm.description}
                  disabled={!canEditEvent}
                  onChange={(event) =>
                    setEventEditForm((prev) => ({ ...prev, description: event.target.value }))
                  }
                />
                <div className="row">
                  <label className="field">
                    <span>Registration deadline</span>
                    <input
                      type="date"
                      value={eventEditForm.registrationDeadline}
                      disabled={!canEditEvent}
                      onChange={(event) =>
                        setEventEditForm((prev) => ({
                          ...prev,
                          registrationDeadline: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <input
                    type="number"
                    placeholder="Registration limit"
                    value={eventEditForm.registrationLimit}
                    disabled={!canEditEvent}
                    onChange={(event) =>
                      setEventEditForm((prev) => ({
                        ...prev,
                        registrationLimit: event.target.value,
                      }))
                    }
                  />
                </div>
                <input
                  placeholder="Tags (comma separated)"
                  value={eventEditForm.tags}
                  disabled={!canEditTags}
                  onChange={(event) =>
                    setEventEditForm((prev) => ({ ...prev, tags: event.target.value }))
                  }
                />
                <button
                  type="button"
                  className="primary"
                  disabled={!canEditEvent}
                  onClick={() =>
                    updateOrganizerEvent(selectedOrganizerEvent._id, {
                      description: eventEditForm.description,
                      registrationDeadline: eventEditForm.registrationDeadline || undefined,
                      registrationLimit:
                        eventEditForm.registrationLimit === ""
                          ? undefined
                          : Number(eventEditForm.registrationLimit),
                      ...(canEditTags
                        ? {
                            tags: eventEditForm.tags
                              ? eventEditForm.tags
                                  .split(",")
                                  .map((tag) => tag.trim())
                                  .filter(Boolean)
                              : undefined,
                          }
                        : {}),
                    })
                  }
                >
                  Save changes
                </button>
              </div>

              <div className="form">
                <h4>Analytics</h4>
                <div className="row">
                  <button type="button" className="ghost" onClick={loadAnalytics}>
                    Load analytics
                  </button>
                  <button type="button" className="ghost" onClick={loadOrders}>
                    Load merch orders
                  </button>
                </div>
                {analytics && (
                  <div className="stats">
                    <div>
                      <span>Registrations</span>
                      <strong>{analytics.totalRegistrations}</strong>
                    </div>
                    <div>
                      <span>Attendance</span>
                      <strong>{analytics.attendedCount}</strong>
                    </div>
                    <div>
                      <span>Revenue</span>
                      <strong>{analytics.revenue}</strong>
                    </div>
                    <div>
                      <span>Avg rating</span>
                      <strong>
                        {analytics.averageRating ? analytics.averageRating.toFixed(2) : "0.00"}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="form">
                <h4>Feedback</h4>
                <div className="row">
                  <select
                    value={organizerFeedbackFilter}
                    onChange={(event) => setOrganizerFeedbackFilter(event.target.value)}
                  >
                    <option value="">All ratings</option>
                    {[5, 4, 3, 2, 1].map((value) => (
                      <option key={`filter-${value}`} value={value}>
                        {value} star
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => loadOrganizerFeedback(organizerEventId)}
                  >
                    Load feedback
                  </button>
                </div>
                {organizerFeedbackSummary && (
                  <div className="stats">
                    <div>
                      <span>Average</span>
                      <strong>
                        {organizerFeedbackSummary.averageRating
                          ? organizerFeedbackSummary.averageRating.toFixed(2)
                          : "0.00"}
                      </strong>
                    </div>
                    <div>
                      <span>Total</span>
                      <strong>{organizerFeedbackSummary.totalFeedback || 0}</strong>
                    </div>
                  </div>
                )}
                {organizerFeedbackStatus && (
                  <p className="status">{organizerFeedbackStatus}</p>
                )}
                {organizerFeedback.length > 0 && (
                  <div className="table">
                    <div className="table-head">
                      <span>Rating</span>
                      <span>Comment</span>
                      <span>Date</span>
                    </div>
                    {organizerFeedback.map((entry) => (
                      <div className="table-row" key={entry._id}>
                        <span>{entry.rating}</span>
                        <span>{entry.comment || "-"}</span>
                        <span>
                          {entry.createdAt
                            ? new Date(entry.createdAt).toLocaleDateString()
                            : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="form">
                <h4>Attendance</h4>
                <div className="stats">
                  <div>
                    <span>Total</span>
                    <strong>{getAttendanceCounts(participantsAll).total}</strong>
                  </div>
                  <div>
                    <span>Checked in</span>
                    <strong>{getAttendanceCounts(participantsAll).attended}</strong>
                  </div>
                  <div>
                    <span>Pending</span>
                    <strong>{getAttendanceCounts(participantsAll).pending}</strong>
                  </div>
                </div>
                <div className="row">
                  <input
                    placeholder="Paste QR payload or ticket ID"
                    value={scanInput}
                    onChange={(event) => setScanInput(event.target.value)}
                  />
                  <button type="button" className="ghost" onClick={handleScanInput}>
                    Scan ticket
                  </button>
                </div>
                <div className="row">
                  <input type="file" accept="image/*" onChange={handleScanFile} />
                  <button type="button" className="ghost" onClick={startCameraScan}>
                    {isScanning ? "Stop camera" : "Start camera"}
                  </button>
                </div>
                {supportsQrDetection() && (
                  <video className="scan-video" ref={videoRef} muted playsInline />
                )}
                <div className="row">
                  <input
                    placeholder="Manual ticket ID"
                    value={manualTicketId}
                    onChange={(event) => setManualTicketId(event.target.value)}
                  />
                  <select
                    value={manualAttendanceStatus}
                    onChange={(event) => setManualAttendanceStatus(event.target.value)}
                  >
                    <option value="attended">Mark attended</option>
                    <option value="registered">Mark not attended</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Override note (optional)"
                  value={manualAttendanceNote}
                  onChange={(event) => setManualAttendanceNote(event.target.value)}
                />
                <button type="button" className="ghost" onClick={handleManualOverride}>
                  Apply manual override
                </button>
                {scanStatus && <p className="status">{scanStatus}</p>}
                {scanResult && (
                  <div className="event-details">
                    <p>
                      Ticket {scanResult.ticketId} marked as {scanResult.status}.
                    </p>
                  </div>
                )}
                <div className="row">
                  <button type="button" className="ghost" onClick={exportParticipants}>
                    Export participants CSV
                  </button>
                  <button type="button" className="ghost" onClick={exportAttendance}>
                    Export attendance CSV
                  </button>
                </div>
              </div>

              <div className="form">
                <h4>Participants</h4>
                <div className="row">
                  <input
                    placeholder="Search name or email"
                    value={organizerParticipantSearch}
                    onChange={(event) => setOrganizerParticipantSearch(event.target.value)}
                  />
                  <select
                    value={organizerParticipantStatus}
                    onChange={(event) => setOrganizerParticipantStatus(event.target.value)}
                  >
                    <option value="">All statuses</option>
                    <option value="registered">Registered</option>
                    <option value="attended">Attended</option>
                  </select>
                </div>
                <div className="row">
                  <button type="button" className="ghost" onClick={loadParticipants}>
                    Load participants
                  </button>
                </div>
                {participantStatus && <p className="status">{participantStatus}</p>}
                {participants.length > 0 && (
                  <div className="table">
                    <div className="table-head">
                      <span>Name</span>
                      <span>Email</span>
                      <span>Ticket</span>
                    </div>
                    {participants.map((entry) => (
                      <div className="table-row" key={entry._id}>
                        <span>{entry.participant?.firstName} {entry.participant?.lastName}</span>
                        <span>{entry.participant?.email}</span>
                        <span>{entry.ticketId}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedOrganizerEvent.type === "merchandise" && (
                <form className="form" onSubmit={updateStock}>
                  <h4>Update Merchandise Stock</h4>
                  <select
                    value={stockUpdate.itemName}
                    onChange={(event) =>
                      setStockUpdate((prev) => ({
                        ...prev,
                        itemName: event.target.value,
                        size: "",
                        color: "",
                      }))
                    }
                  >
                    <option value="">Select item</option>
                    {(selectedOrganizerEvent.merchandiseItems || []).map((item) => (
                      <option key={`stock-${item.name}`} value={item.name}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const { variants, showSize, showColor } = getOrganizerMerchVariantOptions(
                      selectedOrganizerEvent,
                      stockUpdate.itemName
                    );
                    if (variants.length === 0 || (!showSize && !showColor)) {
                      return null;
                    }
                    return (
                      <div className="row">
                        {showSize && (
                          <select
                            value={stockUpdate.size}
                            onChange={(event) =>
                              setStockUpdate((prev) => ({ ...prev, size: event.target.value }))
                            }
                          >
                            <option value="">Select size</option>
                            {getMerchSizes(variants).map((size) => (
                              <option key={`stock-size-${size}`} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                        )}
                        {showColor && (
                          <select
                            value={stockUpdate.color}
                            onChange={(event) =>
                              setStockUpdate((prev) => ({ ...prev, color: event.target.value }))
                            }
                          >
                            <option value="">Select color</option>
                            {getMerchColors(variants, stockUpdate.size || "").map((color) => (
                              <option key={`stock-color-${color}`} value={color}>
                                {color}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })()}
                  <div className="row">
                    <input
                      placeholder="Quantity change"
                      type="number"
                      value={stockUpdate.quantityChange}
                      onChange={(event) =>
                        setStockUpdate((prev) => ({ ...prev, quantityChange: event.target.value }))
                      }
                    />
                    <input
                      placeholder="Set new stock"
                      type="number"
                      value={stockUpdate.newStock}
                      onChange={(event) =>
                        setStockUpdate((prev) => ({ ...prev, newStock: event.target.value }))
                      }
                    />
                  </div>
                  <button type="submit" className="primary">Update stock</button>
                </form>
              )}

              {orders.length > 0 && (
                <div className="table">
                  <div className="table-head">
                    <span>Buyer</span>
                    <span>Item</span>
                    <span>Qty</span>
                  </div>
                  {orders.map((order) => (
                    <div className="table-row" key={order._id}>
                      <span>{order.participant?.email}</span>
                      <span>{order.merchandiseSelection?.itemName}</span>
                      <span>{order.merchandiseSelection?.quantity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {organizerStatus && <p className="status">{organizerStatus}</p>}
          {publishStatus && <p className="status">{publishStatus}</p>}
        </section>
      )}

      {user?.role === "organizer" && organizerTab === "create" && (
        <section className="panel organizer">
          <h2>Create Event (Draft)</h2>
          <form className="form" onSubmit={createEvent}>
            <input
              name="title"
              placeholder="Event title (e.g., Hackathon 2026)"
              title="Event name shown to participants"
              value={createEventForm.title}
              onChange={handleCreateEventChange}
            />
            <textarea
              name="description"
              rows={2}
              placeholder="Event description (what, who, why)"
              title="Brief summary shown on the event detail page"
              value={createEventForm.description}
              onChange={handleCreateEventChange}
            />
            <div className="row">
              <input
                name="location"
                placeholder="Location (e.g., IIIT Hyderabad)"
                title="Where the event happens"
                value={createEventForm.location}
                onChange={handleCreateEventChange}
              />
              <select
                name="type"
                value={createEventForm.type}
                onChange={handleCreateEventChange}
                title="Normal = registration form; Merchandise = items/stock"
              >
                <option value="normal">Normal</option>
                <option value="merchandise">Merchandise</option>
              </select>
            </div>
            <div className="row">
              <select
                name="eligibility"
                value={createEventForm.eligibility}
                onChange={handleCreateEventChange}
                title="Who can register"
              >
                <option value="all">All</option>
                <option value="iiit-only">IIIT only</option>
                <option value="external-only">External only</option>
              </select>
              <label className="builder-check">
                <input
                  type="checkbox"
                  name="teamEnabled"
                  checked={createEventForm.teamEnabled}
                  disabled={createEventForm.type !== "normal"}
                  onChange={handleCreateEventChange}
                />
                Team registration
              </label>
              <label className="field">
                <span>Registration deadline</span>
                <input
                  name="registrationDeadline"
                  type="date"
                  title="Last date to register"
                  value={createEventForm.registrationDeadline}
                  onChange={handleCreateEventChange}
                />
              </label>
            </div>
            {createEventForm.teamEnabled && createEventForm.type === "normal" && (
              <div className="row">
                <input
                  name="teamMinSize"
                  type="number"
                  min="1"
                  placeholder="Min team size"
                  value={createEventForm.teamMinSize}
                  onChange={handleCreateEventChange}
                />
                <input
                  name="teamMaxSize"
                  type="number"
                  min="1"
                  placeholder="Max team size"
                  value={createEventForm.teamMaxSize}
                  onChange={handleCreateEventChange}
                />
              </div>
            )}
            <div className="row">
              <label className="field">
                <span>Event start date</span>
                <input
                  name="startDate"
                  type="date"
                  title="Event start date"
                  value={createEventForm.startDate}
                  onChange={handleCreateEventChange}
                />
              </label>
              <label className="field">
                <span>Event end date</span>
                <input
                  name="endDate"
                  type="date"
                  title="Event end date"
                  value={createEventForm.endDate}
                  onChange={handleCreateEventChange}
                />
              </label>
            </div>
            <div className="row">
              <input
                name="registrationLimit"
                type="number"
                placeholder="Registration limit (0 = unlimited)"
                title="Max registrations allowed"
                value={createEventForm.registrationLimit}
                onChange={handleCreateEventChange}
              />
              <input
                name="registrationFee"
                type="number"
                placeholder="Registration fee (INR)"
                title="Fee per registration"
                value={createEventForm.registrationFee}
                onChange={handleCreateEventChange}
              />
            </div>
            <div className="field">
              <span>Tags</span>
              <div className="chip-row">
                {INTEREST_OPTIONS.map((option) => {
                  const isSelected = tagSelections.includes(option.value);
                  return (
                    <button
                      type="button"
                      key={`tag-${option.value}`}
                      className={`chip-toggle ${isSelected ? "selected" : ""}`}
                      onClick={() => toggleTag(option.value)}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
            {createEventForm.type === "normal" && (
              <div className="builder">
                {formFields.map((field, index) => (
                  <div className="builder-row" key={`field-${index}`}>
                    <input
                      placeholder="Field label"
                      value={field.label}
                      onChange={(event) => {
                        const updated = [...formFields];
                        updated[index] = {
                          ...updated[index],
                          label: event.target.value,
                        };
                        setFormFields(updated);
                      }}
                    />
                    <select
                      value={field.fieldType}
                      onChange={(event) => {
                        const updated = [...formFields];
                        updated[index] = {
                          ...updated[index],
                          fieldType: event.target.value,
                        };
                        setFormFields(updated);
                      }}
                    >
                      <option value="text">Text</option>
                      <option value="dropdown">Dropdown</option>
                      <option value="checkbox">Checkbox</option>
                      <option value="file">File upload</option>
                    </select>
                    <div className="option-editor">
                      {(field.fieldType === "dropdown" || field.fieldType === "checkbox") && (
                        <>
                          <div className="chip-row">
                            {(field.options || []).map((option) => (
                              <span className="chip" key={`${index}-${option}`}>
                                {option}
                                <button
                                  type="button"
                                  onClick={() => removeFieldOption(index, option)}
                                >
                                  x
                                </button>
                              </span>
                            ))}
                          </div>
                          <div className="option-input">
                            <input
                              placeholder="Add option"
                              value={optionDrafts[index] || ""}
                              onChange={(event) => updateOptionDraft(index, event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.preventDefault();
                                  addFieldOption(index);
                                }
                              }}
                            />
                            <button type="button" className="ghost" onClick={() => addFieldOption(index)}>
                              Add
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                    <label className="builder-check">
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(event) => {
                          const updated = [...formFields];
                          updated[index] = {
                            ...updated[index],
                            required: event.target.checked,
                          };
                          setFormFields(updated);
                        }}
                      />
                      Required
                    </label>
                    <div className="builder-actions">
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => {
                          if (index === 0) {
                            return;
                          }
                          const updated = [...formFields];
                          [updated[index - 1], updated[index]] = [
                            updated[index],
                            updated[index - 1],
                          ];
                          setFormFields(updated);
                        }}
                      >
                        Up
                      </button>
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => {
                          if (index === formFields.length - 1) {
                            return;
                          }
                          const updated = [...formFields];
                          [updated[index + 1], updated[index]] = [
                            updated[index],
                            updated[index + 1],
                          ];
                          setFormFields(updated);
                        }}
                      >
                        Down
                      </button>
                    </div>
                  </div>
                ))}
                <div className="row">
                  <button
                    type="button"
                    className="ghost"
                    onClick={() =>
                      setFormFields((prev) => [
                        ...prev,
                        { label: "", fieldType: "text", required: false, options: [] },
                      ])
                    }
                  >
                    Add field
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() =>
                      setFormFields((prev) => prev.slice(0, Math.max(1, prev.length - 1)))
                    }
                  >
                    Remove last
                  </button>
                </div>
              </div>
            )}
            {createEventForm.type === "merchandise" && (
              <div className="merch-builder">
                {merchItems.map((item, itemIndex) => (
                  <div className="merch-item" key={`merch-${itemIndex}`}>
                    <div className="merch-item-header">
                      <input
                        placeholder="Item name (e.g., Hoodie)"
                        value={item.name}
                        onChange={(event) =>
                          updateMerchItemField(itemIndex, "name", event.target.value)
                        }
                      />
                      <input
                        type="number"
                        placeholder="Item stock (optional if variants used)"
                        value={item.stock}
                        onChange={(event) =>
                          updateMerchItemField(itemIndex, "stock", event.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => removeMerchItem(itemIndex)}
                      >
                        Remove item
                      </button>
                    </div>
                    <div className="merch-variants">
                      {Array.isArray(item.variants) &&
                        item.variants.map((variant, variantIndex) => (
                          <div className="merch-variant-row" key={`var-${itemIndex}-${variantIndex}`}>
                            <input
                              placeholder="Size"
                              value={variant.size}
                              onChange={(event) =>
                                updateMerchVariantField(
                                  itemIndex,
                                  variantIndex,
                                  "size",
                                  event.target.value
                                )
                              }
                            />
                            <input
                              placeholder="Color"
                              value={variant.color}
                              onChange={(event) =>
                                updateMerchVariantField(
                                  itemIndex,
                                  variantIndex,
                                  "color",
                                  event.target.value
                                )
                              }
                            />
                            <input
                              type="number"
                              placeholder="Price"
                              value={variant.price}
                              onChange={(event) =>
                                updateMerchVariantField(
                                  itemIndex,
                                  variantIndex,
                                  "price",
                                  event.target.value
                                )
                              }
                            />
                            <input
                              type="number"
                              placeholder="Stock"
                              value={variant.stock}
                              onChange={(event) =>
                                updateMerchVariantField(
                                  itemIndex,
                                  variantIndex,
                                  "stock",
                                  event.target.value
                                )
                              }
                            />
                            <button
                              type="button"
                              className="ghost"
                              onClick={() => removeMerchVariant(itemIndex, variantIndex)}
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      <div className="row">
                        <button
                          type="button"
                          className="ghost"
                          onClick={() => addMerchVariant(itemIndex)}
                        >
                          Add variant
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="row">
                  <button type="button" className="ghost" onClick={addMerchItem}>
                    Add item
                  </button>
                </div>
              </div>
            )}
            {createEventForm.type === "merchandise" && (
              <input
                name="purchaseLimitPerParticipant"
                type="number"
                placeholder="Purchase limit per participant (0 = unlimited)"
                title="Max quantity per participant for merchandise"
                value={createEventForm.purchaseLimitPerParticipant}
                onChange={handleCreateEventChange}
              />
            )}
            <button type="submit" className="primary">Create draft</button>
            {createEventStatus && <p className="status">{createEventStatus}</p>}
          </form>
        </section>
      )}

      {user?.role === "organizer" && organizerTab === "ongoing" && (
        <section className="panel organizer">
          <h2>Ongoing Events</h2>
          {organizerOngoingEvents.length === 0 && (
            <p className="muted">No ongoing events at the moment.</p>
          )}
          <div className="event-grid">
            {organizerOngoingEvents.map((event) => (
              <article className="event-card" key={`ongo-${event._id}`}>
                <div className="tag">ongoing</div>
                <h3>{event.title}</h3>
                <p>{event.description}</p>
                <button type="button" className="ghost" onClick={() => selectOrganizerEvent(event._id)}>
                  View details
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {user?.role === "organizer" && organizerTab === "profile" && (
        <section className="panel organizer">
          <h2>Organizer Profile</h2>
          <div className="form">
            <div className="row">
              <input value={user?.email || ""} readOnly placeholder="Login email (read-only)" />
              <input
                name="organizerName"
                placeholder="Organizer name"
                value={organizerProfileForm.organizerName}
                onChange={handleOrganizerProfileChange}
              />
            </div>
            <div className="row">
              <input
                name="category"
                placeholder="Category"
                value={organizerProfileForm.category}
                onChange={handleOrganizerProfileChange}
              />
              <input
                name="contactEmail"
                type="email"
                placeholder="Contact email"
                value={organizerProfileForm.contactEmail}
                onChange={handleOrganizerProfileChange}
              />
            </div>
            <textarea
              name="description"
              rows={2}
              placeholder="Description"
              value={organizerProfileForm.description}
              onChange={handleOrganizerProfileChange}
            />
            <input
              name="contactNumber"
              placeholder="Contact number"
              value={organizerProfileForm.contactNumber}
              onChange={handleOrganizerProfileChange}
            />
            <input
              name="discordWebhookUrl"
              placeholder="Discord webhook URL"
              value={organizerProfileForm.discordWebhookUrl}
              onChange={handleOrganizerProfileChange}
            />
            <button type="button" className="primary" onClick={saveOrganizerProfile}>
              Save profile
            </button>
            {organizerProfileStatus && <p className="status">{organizerProfileStatus}</p>}
          </div>
          <form className="form" onSubmit={submitResetRequest}>
            <h3>Password Change Request</h3>
            <textarea
              rows={3}
              placeholder="Reason for password reset"
              value={resetReason}
              onChange={(event) => setResetReason(event.target.value)}
            />
            <button type="submit" className="ghost">
              Submit request
            </button>
            {resetRequestStatus && <p className="status">{resetRequestStatus}</p>}
          </form>
        </section>
      )}

      {user?.role === "admin" && adminTab === "dashboard" && (
        <section className="panel admin" id="admin-console">
          <div className="panel-header">
            <div>
              <h2>Admin Dashboard</h2>
              <p className="muted">Monitor organizers and reset requests.</p>
            </div>
            <button type="button" className="ghost" onClick={loadAdminOverview}>
              Refresh dashboard
            </button>
          </div>
          <div className="stats">
            <div>
              <span>Total organizers</span>
              <strong>{adminStats.total}</strong>
            </div>
            <div>
              <span>Active</span>
              <strong>{adminStats.active}</strong>
            </div>
            <div>
              <span>Disabled</span>
              <strong>{adminStats.disabled}</strong>
            </div>
            <div>
              <span>Reset requests</span>
              <strong>{resetRequests.length}</strong>
            </div>
          </div>
          {adminStatus && <p className="status">{adminStatus}</p>}
          {adminResetStatus && <p className="status">{adminResetStatus}</p>}
        </section>
      )}

      {user?.role === "admin" && adminTab === "manage" && (
        <section className="panel admin">
          <h2>Manage Organizers</h2>
          <form className="form" onSubmit={createOrganizer}>
            <input
              name="organizerName"
              placeholder="Organizer name"
              value={newOrganizer.organizerName}
              onChange={handleNewOrganizerChange}
            />
            <div className="row">
              <input
                name="category"
                placeholder="Category"
                value={newOrganizer.category}
                onChange={handleNewOrganizerChange}
              />
              <input
                name="contactEmail"
                type="email"
                placeholder="Contact email"
                value={newOrganizer.contactEmail}
                onChange={handleNewOrganizerChange}
              />
            </div>
            <textarea
              name="description"
              rows={3}
              placeholder="Description"
              value={newOrganizer.description}
              onChange={handleNewOrganizerChange}
            />
            <button type="submit" className="primary">Create organizer</button>
          </form>

          <div className="row">
            <input
              placeholder="Search organizers"
              value={adminSearch}
              onChange={(event) => setAdminSearch(event.target.value)}
            />
            <select
              value={adminStatusFilter}
              onChange={(event) => setAdminStatusFilter(event.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>

          <button type="button" className="ghost" onClick={loadOrganizers}>
            Refresh organizers
          </button>

          {credentials && (
            <div className="credentials">
              <strong>Credentials</strong>
              {credentials.loginEmail && <span>Email: {credentials.loginEmail}</span>}
              <span>Password: {credentials.password}</span>
            </div>
          )}

          {adminStatus && <p className="status">{adminStatus}</p>}

          {filteredAdminOrganizers.length > 0 && (
            <div className="table">
              <div className="table-head">
                <span>Organizer</span>
                <span>Email</span>
                <span>Status</span>
              </div>
              {filteredAdminOrganizers.map((organizer) => (
                <div className="table-row" key={organizer._id}>
                  <span>{organizer.organizerName}</span>
                  <span>{organizer.email}</span>
                  <span>{organizer.isActive ? "Active" : "Disabled"}</span>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => toggleOrganizer(organizer._id, organizer.isActive)}
                    >
                      {organizer.isActive ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => resetOrganizerPassword(organizer._id)}
                    >
                      Reset password
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => deleteOrganizer(organizer._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {filteredAdminOrganizers.length === 0 && (
            <p className="muted">No organizers match your filters.</p>
          )}
        </section>
      )}

      {user?.role === "admin" && adminTab === "resets" && (
        <section className="panel admin">
          <h2>Password Reset Requests</h2>
          <div className="row">
            <input
              placeholder="Admin comment"
              value={adminResetComment}
              onChange={(event) => setAdminResetComment(event.target.value)}
            />
            <button type="button" className="ghost" onClick={loadResetRequests}>
              Refresh requests
            </button>
          </div>
          {adminResetStatus && <p className="status">{adminResetStatus}</p>}
          {resetCredentials && (
            <div className="credentials">
              <strong>New Password</strong>
              <span>Password: {resetCredentials.password}</span>
            </div>
          )}
          {resetRequests.length > 0 && (
            <div className="table">
              <div className="table-head">
                <span>Organizer</span>
                <span>Reason</span>
                <span>Status</span>
              </div>
              {resetRequests.map((request) => (
                <div className="table-row" key={request._id}>
                  <span>{request.organizer?.organizerName || request.organizer?.email}</span>
                  <span>{request.reason}</span>
                  <span>{request.status}</span>
                  {request.status === "pending" && (
                    <div className="table-actions">
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => updateResetRequest(request._id, "approved")}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => updateResetRequest(request._id, "rejected")}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {resetRequests.length === 0 && (
            <p className="muted">No reset requests available.</p>
          )}
        </section>
      )}

    </div>
  );
}

export default App;
