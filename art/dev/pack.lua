local job = json.decode(io.open(app.params.job, "r"):read("a"))
for _, s in ipairs(job) do
  local sprite = Sprite(s.w, s.h, ColorMode.RGB)
  for i = 2, s.frames do sprite:newEmptyFrame(i) end
  for i, ms in ipairs(s.ms) do sprite.frames[i].duration = ms / 1000 end
  for i, l in ipairs(s.layers) do
    local layer = i == 1 and sprite.layers[1] or sprite:newLayer()
    layer.name = l.name
    for f = 1, s.frames do
      local image = Image(s.w, s.h, ColorMode.RGB)
      local file = assert(io.open(l.files[f], "rb"))
      image.bytes = file:read("a")
      file:close()
      sprite:newCel(layer, f, image, Point(0, 0))
    end
  end
  for _, t in ipairs(s.tags) do
    local tag = sprite:newTag(t.from + 1, t.to + 1)
    tag.name = t.name
  end
  sprite:saveAs(s.path)
  sprite:close()
end
