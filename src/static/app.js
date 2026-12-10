document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const signupContainer = document.getElementById("signup-container");
  const messageDiv = document.getElementById("message");
  const accountButton = document.getElementById("account-button");
  const accountLabel = document.getElementById("account-label");
  const loginDialog = document.getElementById("login-dialog");
  const loginForm = document.getElementById("login-form");
  const loginMessage = document.getElementById("login-message");
  const teacherStatus = document.getElementById("teacher-status");
  const logoutButton = document.getElementById("logout-button");
  let isTeacher = false;

  function showMessage(element, text, isError = false) {
    element.textContent = text;
    element.className = isError ? "error" : "success";
    element.classList.remove("hidden");
  }

  function updateTeacherView(authenticated) {
    isTeacher = authenticated;
    signupContainer.hidden = !authenticated;
    accountLabel.textContent = authenticated ? "Teacher Account" : "Teacher Login";
    loginForm.hidden = authenticated;
    teacherStatus.hidden = !authenticated;
    logoutButton.hidden = !authenticated;
    loginMessage.classList.add("hidden");
  }

  async function refreshAuthentication() {
    const response = await fetch("/auth/session");
    if (!response.ok) {
      throw new Error("Unable to check teacher login status");
    }
    const session = await response.json();
    updateTeacherView(session.authenticated);
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error("Unable to load activities");
      }
      const activities = await response.json();

      activitiesList.innerHTML = "";
      activitySelect.replaceChildren(activitySelect.options[0]);

      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";
        const spotsLeft =
          details.max_participants - details.participants.length;

        const title = document.createElement("h4");
        title.textContent = name;
        activityCard.appendChild(title);

        const description = document.createElement("p");
        description.textContent = details.description;
        activityCard.appendChild(description);

        const schedule = document.createElement("p");
        const scheduleLabel = document.createElement("strong");
        scheduleLabel.textContent = "Schedule: ";
        schedule.append(scheduleLabel, details.schedule);
        activityCard.appendChild(schedule);

        const availability = document.createElement("p");
        const availabilityLabel = document.createElement("strong");
        availabilityLabel.textContent = "Availability: ";
        availability.append(availabilityLabel, `${spotsLeft} spots left`);
        activityCard.appendChild(availability);

        const participantsContainer = document.createElement("div");
        participantsContainer.className = "participants-container";
        if (details.participants.length > 0) {
          const participantsSection = document.createElement("div");
          participantsSection.className = "participants-section";
          const participantsHeading = document.createElement("h5");
          participantsHeading.textContent = "Participants:";
          const participantsList = document.createElement("ul");
          participantsList.className = "participants-list";

          details.participants.forEach((email) => {
            const participant = document.createElement("li");
            const participantEmail = document.createElement("span");
            participantEmail.className = "participant-email";
            participantEmail.textContent = email;
            participant.appendChild(participantEmail);

            if (isTeacher) {
              const removeButton = document.createElement("button");
              removeButton.className = "delete-btn";
              removeButton.type = "button";
              removeButton.textContent = "❌";
              removeButton.setAttribute("aria-label", `Unregister ${email}`);
              removeButton.addEventListener("click", () =>
                handleUnregister(name, email)
              );
              participant.appendChild(removeButton);
            }
            participantsList.appendChild(participant);
          });

          participantsSection.append(participantsHeading, participantsList);
          participantsContainer.appendChild(participantsSection);
        } else {
          const noParticipants = document.createElement("p");
          const message = document.createElement("em");
          message.textContent = "No participants yet";
          noParticipants.appendChild(message);
          participantsContainer.appendChild(noParticipants);
        }
        activityCard.appendChild(participantsContainer);

        activitiesList.appendChild(activityCard);

        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  async function handleUnregister(activity, email) {
    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();
      if (response.ok) {
        showMessage(messageDiv, result.message);
        fetchActivities();
      } else if (response.status === 401) {
        updateTeacherView(false);
        showMessage(messageDiv, "Please log in as a teacher to continue.", true);
        await fetchActivities();
      } else {
        showMessage(messageDiv, result.detail || "An error occurred", true);
      }
    } catch (error) {
      showMessage(messageDiv, "Failed to unregister. Please try again.", true);
      console.error("Error unregistering:", error);
    }
  }

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();
      if (response.ok) {
        showMessage(messageDiv, result.message);
        signupForm.reset();
        fetchActivities();
      } else if (response.status === 401) {
        updateTeacherView(false);
        showMessage(messageDiv, "Please log in as a teacher to continue.", true);
        await fetchActivities();
      } else {
        showMessage(messageDiv, result.detail || "An error occurred", true);
      }
    } catch (error) {
      showMessage(messageDiv, "Failed to sign up. Please try again.", true);
      console.error("Error signing up:", error);
    }
  });

  accountButton.addEventListener("click", () => loginDialog.showModal());
  document.getElementById("close-login").addEventListener("click", () => {
    loginDialog.close();
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.get("username"),
          password: formData.get("password"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        showMessage(loginMessage, result.detail || "Unable to log in.", true);
        return;
      }
      loginForm.reset();
      await refreshAuthentication();
      await fetchActivities();
      loginDialog.close();
    } catch (error) {
      showMessage(loginMessage, "Unable to log in. Please try again.", true);
      console.error("Error logging in:", error);
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      const response = await fetch("/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("Unable to log out");
      }
      updateTeacherView(false);
      await fetchActivities();
    } catch (error) {
      showMessage(loginMessage, "Unable to log out. Please try again.", true);
      console.error("Error logging out:", error);
    }
  });

  async function initialize() {
    try {
      await refreshAuthentication();
    } catch (error) {
      updateTeacherView(false);
      showMessage(messageDiv, "Unable to check teacher login status.", true);
      console.error("Error checking teacher login status:", error);
    }
    await fetchActivities();
  }

  initialize();
});
