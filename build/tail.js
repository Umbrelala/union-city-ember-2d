S = baseState();
if (hasSave()) S.saveExists = true;
lastTime = performance.now() / 1000;
requestAnimationFrame(frame);
})();
</script>
</body>
</html>
