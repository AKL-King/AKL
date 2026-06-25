(function () {
  "use strict";

  const Game = window.Game = window.Game || {};

  const nodeTypes = {
    start: { label: "Start", icon: "🏁", detail: "冒险起点" },
    battle: { label: "继续战斗", icon: "⚔️", detail: "安全的短程路线 · 普通奖励" },
    elite: { label: "精英战斗", icon: "🩸", detail: "危险的远程路线 · 更优奖励" },
    pharmacy: { label: "药坊", icon: "🧪", detail: "购买恢复或体力药水" },
    arcane_table: { label: "秘术台", icon: "🔮", detail: "升华或重构卡牌" },
    boss: { label: "BOSS", icon: "👑💀", detail: "最终决战" }
  };

  function stageY(stage, finalStage) {
    return 89 - ((stage - 1) / (finalStage - 1)) * 79;
  }

  function nodeX(stage, count, index, type) {
    if (stage === 1) return 18;
    if (type === "boss") return 52;
    if (count === 1) return stage === 2 ? 31 : 50;

    const positions = count === 2
      ? [32, 69]
      : count === 4
        ? [17, 39, 61, 83]
        : [22, 50, 78];
    const zigzag = stage % 2 === 0 ? 2 : -2;
    return Math.max(12, Math.min(88, positions[index] + zigzag));
  }

  function createNode(stage, type, index, count, extra = {}) {
    return {
      id: `stage-${stage}-${type}-${index}`,
      stage,
      type,
      status: "locked",
      x: nodeX(stage, count, index, type),
      y: stageY(stage, Game.state.finalMapLevel),
      connections: [],
      alwaysVisible: false,
      ...extra
    };
  }

  function stageNodes(stage) {
    return Game.state.mapStages.find(item => item.stage === stage)?.nodes || [];
  }

  function pickTarget(stage, preferredType, sourceIndex) {
    const candidates = stageNodes(stage);
    if (candidates.length === 0) return null;
    const preferred = candidates.filter(node => node.type === preferredType);
    const pool = preferred.length > 0 ? preferred : candidates;
    return pool[sourceIndex % pool.length];
  }

  function addConnection(source, target, pathType) {
    if (!target || source.connections.some(edge => edge.targetId === target.id)) return;
    source.connections.push({
      targetId: target.id,
      distance: target.stage - source.stage,
      pathType
    });
  }

  function buildConnections() {
    const state = Game.state;
    const finalStage = state.finalMapLevel;
    const allNodes = state.mapStages.flatMap(stage => stage.nodes);

    allNodes.forEach((source, sourceIndex) => {
      if (source.type === "boss") return;

      // 起点严格只通往唯一入口战斗，首战之后才开放远程分支。
      if (source.type === "start") {
        addConnection(source, pickTarget(2, "battle", 0), "short");
        return;
      }

      // 短路安全稳定，中路偏资源，长路优先落向精英节点。
      if (source.stage + 1 < finalStage) {
        addConnection(source, pickTarget(source.stage + 1, "battle", sourceIndex), "short");
      } else if (source.stage + 1 === finalStage) {
        addConnection(source, pickTarget(finalStage, "boss", sourceIndex), "short");
      }

      if (source.stage + 2 < finalStage) {
        const targetStageNodes = stageNodes(source.stage + 2);
        const resourceNode = targetStageNodes.find(node => node.type === "pharmacy");
        const middleTargetType = source.type === "arcane_table" && resourceNode
          ? resourceNode.type
          : "arcane_table";
        addConnection(
          source,
          pickTarget(source.stage + 2, middleTargetType, sourceIndex),
          "mid"
        );
      } else if (source.stage + 2 === finalStage && source.stage >= finalStage - 2) {
        addConnection(source, pickTarget(finalStage, "boss", sourceIndex), "mid");
      }

      // 禁止从第 9 层直接跨三层进入 Boss；Boss 仅接受最后两层的汇聚路线。
      if (source.stage + 3 < finalStage) {
        addConnection(source, pickTarget(source.stage + 3, "elite", sourceIndex), "long");
      }
    });
  }

  function generate() {
    const state = Game.state;
    const stages = [{
      stage: 1,
      nodes: [createNode(1, "start", 0, 1, { status: "completed", alwaysVisible: true })]
    }];

    stages.push({ stage: 2, nodes: [createNode(2, "battle", 0, 1)] });

    for (let stage = 3; stage < state.finalMapLevel; stage++) {
      const types = ["battle", "arcane_table", "pharmacy", "elite"];
      stages.push({
        stage,
        nodes: types.map((type, index) => createNode(stage, type, index, types.length))
      });
    }

    stages.push({
      stage: state.finalMapLevel,
      nodes: [createNode(state.finalMapLevel, "boss", 0, 1, { alwaysVisible: true })]
    });

    state.mapStages = stages;
    state.activeMapNodeId = null;
    buildConnections();
  }

  function findNode(nodeId) {
    return Game.state.mapStages
      .flatMap(stage => stage.nodes)
      .find(node => node.id === nodeId) || null;
  }

  function completeActiveNode() {
    const state = Game.state;
    if (!state.activeMapNodeId) return null;

    const activeNode = findNode(state.activeMapNodeId);
    if (activeNode) activeNode.status = "completed";
    state.activeMapNodeId = null;
    return activeNode;
  }

  function revealConnections(node) {
    if (!node) return;
    node.connections.forEach(edge => {
      const target = findNode(edge.targetId);
      if (target && ["locked", "revealed"].includes(target.status)) target.status = "current";
    });
  }

  function show(message) {
    const state = Game.state;
    const ui = Game.ui;
    if (state.bossDefeated) return;

    const completedNode = completeActiveNode();
    if (completedNode) revealConnections(completedNode);
    else revealConnections(findNode("stage-1-start-0"));

    state.gameState = "map";
    state.battleState = "map";

    ui.battleScreen.hidden = true;
    ui.mapPanel.hidden = false;
    ui.mapTitle.textContent = `远征深度 ${state.mapLevel} / ${state.finalMapLevel}`;
    ui.mapMessage.textContent = message || "选择短、中或长程路线。更远的路线通常意味着更高风险与更好回报。";

    render();
    Game.updateDisplay();
  }

  function pathData(fromNode, toNode) {
    const middleY = (fromNode.y + toNode.y) / 2;
    return `M ${fromNode.x} ${fromNode.y} C ${fromNode.x} ${middleY}, ${toNode.x} ${middleY}, ${toNode.x} ${toNode.y}`;
  }

  function visibleConnections() {
    const connections = [];

    Game.state.mapStages.flatMap(stage => stage.nodes).forEach(fromNode => {
      if (fromNode.status !== "completed") return;
      fromNode.connections.forEach(edge => {
        const toNode = findNode(edge.targetId);
        if (!toNode || !["completed", "current"].includes(toNode.status)) return;
        connections.push({
          fromNode,
          toNode,
          pathType: edge.pathType,
          distance: edge.distance,
          status: toNode.status === "completed" ? "completed" : "current"
        });
      });
    });

    return connections;
  }

  function visibleNodes() {
    return Game.state.mapStages
      .flatMap(stage => stage.nodes)
      .filter(node => node.status === "completed" || node.status === "current" || node.alwaysVisible);
  }

  function renderConnections(connections, target) {
    target.innerHTML = connections.map(connection => (
      `<path class="map-path path-${connection.pathType} ${connection.status}" data-distance="${connection.distance}" d="${pathData(connection.fromNode, connection.toNode)}" />`
    )).join("");
  }

  function renderFog(nodes, connections, target, idPrefix) {
    const corridorMasks = connections.map(connection => (
      `<path d="${pathData(connection.fromNode, connection.toNode)}" fill="none" stroke="black" stroke-width="7" stroke-linecap="round" />`
    )).join("");
    const nodeMasks = nodes.map(node => {
      const radius = node.status === "current" ? 8.5 : node.type === "boss" ? 6.5 : 6;
      return `<circle cx="${node.x}" cy="${node.y}" r="${radius}" fill="black" />`;
    }).join("");

    const filterId = `fog-soft-edge-${idPrefix}`;
    const maskId = `visible-map-mask-${idPrefix}`;
    target.innerHTML = `
      <defs>
        <filter id="${filterId}"><feGaussianBlur stdDeviation="1.8" /></filter>
        <mask id="${maskId}">
          <rect width="100" height="100" fill="white" />
          <g filter="url(#${filterId})">${corridorMasks}${nodeMasks}</g>
        </mask>
      </defs>
      <rect width="100" height="100" fill="#090711" fill-opacity="0.76" mask="url(#${maskId})" />
      <rect width="100" height="100" fill="#604f72" fill-opacity="0.08" mask="url(#${maskId})" />
    `;
  }

  function currentPlayerNodeId() {
    const state = Game.state;
    if (state.activeMapNodeId) return state.activeMapNodeId;
    return state.mapStages.flatMap(stage => stage.nodes)
      .filter(node => node.status === "completed")
      .sort((a, b) => b.stage - a.stage)[0]?.id || null;
  }

  function renderNode(node, target, interactive, playerNodeId) {
    const metadata = node.stage === 2 && node.type === "battle"
      ? { ...nodeTypes.battle, label: "入口战斗", detail: "完成首战后解锁远程分支路线" }
      : nodeTypes[node.type];
    const button = document.createElement("button");
    const identityClass = `type-${node.type}`;
    const specialClass = node.type === "start" ? "start" : node.type === "boss" ? "boss" : "";
    const playerClass = node.id === playerNodeId ? "player-position" : "";

    button.type = "button";
    button.className = `map-route-node ${node.status} ${identityClass} ${specialClass} ${playerClass}`.trim();
    button.style.left = `${node.x}%`;
    button.style.top = `${node.y}%`;
    button.dataset.nodeId = node.id;
    button.disabled = !interactive || node.status !== "current";
    button.setAttribute("aria-label", `${metadata.label}：${metadata.detail}`);
    button.innerHTML = `<span class="node-icon">${metadata.icon}</span><span class="node-name">${metadata.label}</span>`;

    if (interactive && node.status === "current") {
      button.title = metadata.detail;
      button.addEventListener("click", () => selectNode(node.id));
    }
    target.appendChild(button);
  }

  function renderInto(view, interactive, idPrefix) {
    const nodes = visibleNodes();
    const connections = visibleConnections();
    const playerNodeId = currentPlayerNodeId();

    renderFog(nodes, connections, view.fog, idPrefix);
    renderConnections(connections, view.connections);
    view.nodes.innerHTML = "";
    nodes.forEach(node => renderNode(node, view.nodes, interactive, playerNodeId));
  }

  function render() {
    renderInto({ fog: Game.ui.mapFog, connections: Game.ui.mapConnections, nodes: Game.ui.mapOptions }, true, "main");
  }

  function renderOverlay() {
    renderInto({
      fog: Game.ui.overlayMapFog,
      connections: Game.ui.overlayMapConnections,
      nodes: Game.ui.overlayMapOptions
    }, false, "overlay");
  }

  function playBossNodeGlow(nodeId) {
    const ui = Game.ui;
    const bossNode = ui.mapOptions?.querySelector(`[data-node-id="${nodeId}"]`);
    const mapBoard = ui.mapPanel?.querySelector(".adventure-map");
    const activePaths = ui.mapConnections?.querySelectorAll(".map-path.current") || [];

    ui.mapMessage.textContent = "不死王座正在苏醒……";
    mapBoard?.classList.add("boss-node-cinematic", "boss-domain-awakening");
    bossNode?.classList.add("boss-node-glow", "boss-node-rupture");
    document.body.classList.add("boss-map-impact-shake");
    activePaths.forEach((path, index) => {
      path.classList.add("boss-path-flow", "boss-path-awaken");
      path.style.setProperty("--boss-path-delay", `${index * 90}ms`);
    });

    return new Promise(resolve => {
      window.setTimeout(() => {
        mapBoard?.classList.remove("boss-node-cinematic", "boss-domain-awakening");
        bossNode?.classList.remove("boss-node-glow", "boss-node-rupture");
        document.body.classList.remove("boss-map-impact-shake");
        activePaths.forEach(path => {
          path.classList.remove("boss-path-flow", "boss-path-awaken");
          path.style.removeProperty("--boss-path-delay");
        });
        resolve();
      }, 980);
    });
  }

  function selectNode(nodeId) {
    const state = Game.state;
    const node = findNode(nodeId);
    if (state.battleState !== "map" || !node || node.status !== "current") return;
    if (["battle", "elite", "boss"].includes(node.type)) Game.createBattleCheckpoint?.();

    state.mapStages.flatMap(stage => stage.nodes).forEach(otherNode => {
      if (otherNode.id !== node.id && otherNode.status === "current") otherNode.status = "revealed";
    });
    state.activeMapNodeId = node.id;
    state.mapLevel = node.stage;
    state.nodeInProgress = true;

    if (node.type === "pharmacy") return Game.pharmacy.open();
    if (node.type === "arcane_table") return Game.arcane.open();
    if (node.type === "boss") {
      render();
      playBossNodeGlow(node.id).then(() => Game.battle.startBattle(node.type));
      return;
    }
    Game.battle.startBattle(node.type);
  }

  Game.playBossNodeGlow = playBossNodeGlow;
  Game.map = { generate, show, render, renderOverlay, playBossNodeGlow };
})();
